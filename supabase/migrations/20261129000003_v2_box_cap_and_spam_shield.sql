-- Migration 3: 10-Box Creation Cap, Anti-Spam Database Triggers, & Same-Network Signup Shield

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 1. Private append-only log tracking hashed network signups (zero raw IPs stored, inaccessible to anon/authenticated)
create table if not exists private.v2_network_signup_log (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null,
  ua_hash text not null default '',
  created_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table private.v2_network_signup_log enable row level security;
revoke all on table private.v2_network_signup_log from public, anon, authenticated;

create index if not exists v2_net_signup_ip_created_idx
  on private.v2_network_signup_log (ip_hash, created_at desc);
create index if not exists v2_net_signup_created_idx
  on private.v2_network_signup_log (created_at desc);

-- Atomic RPC callable ONLY by service_role inside the `register-v2` Edge Function
create or replace function public.v2_record_network_signup(
  p_ip_hash text,
  p_ua_hash text default '',
  p_user_id uuid default null,
  p_commit boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last_min int;
  v_last_15m int;
  v_last_hour int;
  v_global_burst int;
begin
  if not p_commit then
    select
      count(*) filter (where created_at > now() - interval '60 seconds'),
      count(*) filter (where created_at > now() - interval '15 minutes'),
      count(*)
    into v_last_min, v_last_15m, v_last_hour
    from private.v2_network_signup_log
    where ip_hash = p_ip_hash
      and created_at > now() - interval '60 minutes';

    if v_last_min >= 1 then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'Baksho Shield: An account was just created on your network. Please wait 1 minute before creating another account.'
      );
    end if;

    if v_last_15m >= 2 then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'Baksho Shield: Multiple accounts were recently created from your network. Please wait 15 minutes before registering again.'
      );
    end if;

    if v_last_hour >= 3 then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'Baksho Shield: Hourly account creation limit reached for this network. Please try again later.'
      );
    end if;

    select count(*) into v_global_burst
    from private.v2_network_signup_log
    where created_at > now() - interval '15 seconds';

    if v_global_burst >= 8 then
      return jsonb_build_object(
        'allowed', false,
        'reason', 'Baksho Shield: Unusual automated signup burst detected. Please wait a few seconds and try again.'
      );
    end if;

    return jsonb_build_object('allowed', true, 'reason', null);
  end if;

  insert into private.v2_network_signup_log (ip_hash, ua_hash, created_user_id)
  values (p_ip_hash, coalesce(p_ua_hash, ''), p_user_id);

  return jsonb_build_object('allowed', true, 'reason', null);
end;
$$;

revoke all on function public.v2_record_network_signup(text, text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.v2_record_network_signup(text, text, uuid, boolean) to service_role;

-- 2. Composite indexes for sub-millisecond anti-spam trigger lookups
create index if not exists v2_boxes_creator_created_idx on public.v2_boxes (created_by, created_at desc);
create index if not exists v2_posts_user_created_idx on public.v2_posts (user_id, created_at desc);
create index if not exists v2_comments_user_created_idx on public.v2_comments (user_id, created_at desc);
create index if not exists v2_box_messages_user_created_idx on public.v2_box_messages (user_id, created_at desc);
create index if not exists v2_box_invites_inviter_created_idx on public.v2_box_invites (inviter_id, created_at desc);

-- 3. Enforce Max 10 Boxes per user + Box creation anti-spam cooldown
create or replace function private.v2_guard_boxes_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total_boxes int;
  v_last_created timestamptz;
begin
  select count(*), max(created_at)
  into v_total_boxes, v_last_created
  from public.v2_boxes
  where created_by = new.created_by;

  if v_total_boxes >= 10 then
    raise exception 'Box limit reached: Each chef can create at most 10 Boxes (10/10).'
      using errcode = 'P0001';
  end if;

  if v_last_created is not null and v_last_created > now() - interval '10 seconds' then
    raise exception 'Baksho Shield: Please wait a few seconds before creating another Box.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.v2_guard_boxes_insert() from public, anon, authenticated;

create or replace trigger trg_v2_guard_boxes_insert
before insert on public.v2_boxes
for each row execute function private.v2_guard_boxes_insert();

-- 4. Anti-spam & duplicate shield on Posts (`public.v2_posts`)
create or replace function private.v2_guard_posts_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent_count int;
  v_last_at timestamptz;
begin
  select count(*), max(created_at)
  into v_recent_count, v_last_at
  from public.v2_posts
  where user_id = new.user_id
    and created_at > now() - interval '10 minutes';

  if v_last_at is not null and v_last_at > now() - interval '8 seconds' then
    raise exception 'Baksho Shield: Slow down! Wait a few seconds before cooking another potato.'
      using errcode = 'P0001';
  end if;

  if v_recent_count >= 8 then
    raise exception 'Baksho Shield: Post rate limit reached (max 8 stories per 10 minutes). Take a short breather!'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.v2_posts p
    where p.user_id = new.user_id
      and p.created_at > now() - interval '5 minutes'
      and lower(btrim(p.content)) = lower(btrim(new.content))
  ) then
    raise exception 'Baksho Shield: Duplicate story detected — you just cooked this exact potato!'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.v2_guard_posts_insert() from public, anon, authenticated;

create or replace trigger trg_v2_guard_posts_insert
before insert on public.v2_posts
for each row execute function private.v2_guard_posts_insert();

-- 5. Anti-spam & duplicate shield on Comments (`public.v2_comments`)
create or replace function private.v2_guard_comments_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent_count int;
  v_last_at timestamptz;
begin
  select count(*), max(created_at)
  into v_recent_count, v_last_at
  from public.v2_comments
  where user_id = new.user_id
    and created_at > now() - interval '5 minutes';

  if v_last_at is not null and v_last_at > now() - interval '3 seconds' then
    raise exception 'Baksho Shield: Slow down! Wait a moment before posting another comment.'
      using errcode = 'P0001';
  end if;

  if v_recent_count >= 15 then
    raise exception 'Baksho Shield: Comment rate limit reached. Please wait a couple of minutes.'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.v2_comments c
    where c.user_id = new.user_id
      and c.post_id = new.post_id
      and c.created_at > now() - interval '2 minutes'
      and lower(btrim(c.content)) = lower(btrim(new.content))
  ) then
    raise exception 'Baksho Shield: Duplicate comment blocked.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.v2_guard_comments_insert() from public, anon, authenticated;

create or replace trigger trg_v2_guard_comments_insert
before insert on public.v2_comments
for each row execute function private.v2_guard_comments_insert();

-- 6. Anti-flood & repeat-spam shield on Box Chat (`public.v2_box_messages`)
create or replace function private.v2_guard_messages_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_burst_8s int;
  v_burst_60s int;
  v_same_recent int;
begin
  select
    count(*) filter (where created_at > now() - interval '8 seconds'),
    count(*)
  into v_burst_8s, v_burst_60s
  from public.v2_box_messages
  where user_id = new.user_id
    and created_at > now() - interval '60 seconds';

  if v_burst_8s >= 6 or v_burst_60s >= 25 then
    raise exception 'Baksho Shield: Chat flood protection triggered — slow down a bit!'
      using errcode = 'P0001';
  end if;

  select count(*)
  into v_same_recent
  from (
    select content
    from public.v2_box_messages
    where box_id = new.box_id
      and user_id = new.user_id
      and created_at > now() - interval '25 seconds'
    order by created_at desc
    limit 2
  ) r
  where lower(btrim(r.content)) = lower(btrim(new.content));

  if v_same_recent >= 2 then
    raise exception 'Baksho Shield: Please avoid spamming repeated messages in chat.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.v2_guard_messages_insert() from public, anon, authenticated;

create or replace trigger trg_v2_guard_messages_insert
before insert on public.v2_box_messages
for each row execute function private.v2_guard_messages_insert();

-- 7. Anti-spam rate limit on Box Invites (`public.v2_box_invites`)
create or replace function private.v2_guard_invites_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent_invites int;
begin
  select count(*)
  into v_recent_invites
  from public.v2_box_invites
  where inviter_id = new.inviter_id
    and created_at > now() - interval '5 minutes';

  if v_recent_invites >= 12 then
    raise exception 'Baksho Shield: Invite rate limit reached. Please wait a few minutes before sending more invites.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.v2_guard_invites_insert() from public, anon, authenticated;

create or replace trigger trg_v2_guard_invites_insert
before insert on public.v2_box_invites
for each row execute function private.v2_guard_invites_insert();

create policy "v2_net_signup_service_only"
on private.v2_network_signup_log
for all
to service_role
using (true)
with check (true);
