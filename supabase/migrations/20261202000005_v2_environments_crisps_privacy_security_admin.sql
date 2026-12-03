-- Migration 5: Box Environments & Custom Roles, Admin Invite Approval, Join/Leave System Messages,
-- Box-Mates-Only Crisps + Music/Transform, Photo Protection & Focus, Security Gates, Analytics, & Zero-Trust Admin Vault

-- 1. Ensure Read Receipts default ON & add Moderation columns to v2_profiles
alter table public.v2_profiles
  alter column read_receipts_enabled set default true;

update public.v2_profiles
set read_receipts_enabled = true
where read_receipts_enabled is null;

alter table public.v2_profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspended_until timestamptz,
  add column if not exists suspension_reason text check (suspension_reason is null or char_length(suspension_reason) <= 500),
  add column if not exists is_banned boolean not null default false,
  add column if not exists ban_reason text check (ban_reason is null or char_length(ban_reason) <= 500);

create or replace function private.v2_protect_profile_moderation_cols()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('role', true) in ('anon', 'authenticated') then
    new.is_suspended := old.is_suspended;
    new.suspended_until := old.suspended_until;
    new.suspension_reason := old.suspension_reason;
    new.is_banned := old.is_banned;
    new.ban_reason := old.ban_reason;
  end if;
  return new;
end;
$$;

revoke all on function private.v2_protect_profile_moderation_cols() from public, anon, authenticated;

create or replace trigger trg_v2_protect_profile_moderation
before update on public.v2_profiles
for each row execute function private.v2_protect_profile_moderation_cols();

create or replace function private.v2_assert_account_active(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_banned boolean;
  v_ban_reason text;
  v_suspended boolean;
  v_susp_until timestamptz;
  v_susp_reason text;
begin
  if p_user_id is null then
    return;
  end if;

  select is_banned, ban_reason, is_suspended, suspended_until, suspension_reason
  into v_banned, v_ban_reason, v_suspended, v_susp_until, v_susp_reason
  from public.v2_profiles
  where id = p_user_id;

  if coalesce(v_banned, false) then
    raise exception 'Access Permanently Restricted: %', coalesce(v_ban_reason, 'Account banned by platform administrator.')
      using errcode = 'P0001';
  end if;

  if coalesce(v_suspended, false) and (v_susp_until is null or v_susp_until > now()) then
    raise exception 'Account Suspended: %', coalesce(v_susp_reason, 'Your account is temporarily suspended.')
      using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function private.v2_assert_account_active(uuid) from public, anon, authenticated;

-- 2. Box Environments, Custom Roles, Admin Invite-Request Approval, & Join/Leave System Messages
alter table public.v2_boxes
  add column if not exists environment text not null default 'regular' check (char_length(environment) <= 40),
  add column if not exists require_admin_approval boolean not null default false,
  add column if not exists show_join_leave_msgs boolean not null default true;

alter table public.v2_box_members
  add column if not exists custom_role text check (custom_role is null or char_length(btrim(custom_role)) <= 50);

alter table public.v2_box_invites
  add column if not exists awaiting_admin_approval boolean not null default false;

alter table public.v2_box_messages
  add column if not exists msg_type text not null default 'user' check (msg_type in ('user', 'system'));

-- Allow Box Admins to update/manage invites for their Box as well
alter policy "v2_box_invites_update" on public.v2_box_invites
  using (
    invitee_id = (select auth.uid())
    or inviter_id = (select auth.uid())
    or exists (
      select 1 from public.v2_box_members adm
      where adm.box_id = public.v2_box_invites.box_id
        and adm.user_id = (select auth.uid())
        and adm.role = 'admin'
    )
  )
  with check (
    invitee_id = (select auth.uid())
    or inviter_id = (select auth.uid())
    or exists (
      select 1 from public.v2_box_members adm
      where adm.box_id = public.v2_box_invites.box_id
        and adm.user_id = (select auth.uid())
        and adm.role = 'admin'
    )
  );

-- Enforce require_admin_approval when joining a Box via member invite
alter policy "v2_box_members_insert" on public.v2_box_members
  with check (
    (
      user_id = (select auth.uid())
      and role = 'admin'
      and exists (
        select 1 from public.v2_boxes b
        where b.id = public.v2_box_members.box_id
          and b.created_by = (select auth.uid())
      )
    )
    or (
      user_id = (select auth.uid())
      and role = 'member'
      and exists (
        select 1
        from public.v2_box_invites i
        join public.v2_boxes b on b.id = i.box_id
        where i.box_id = public.v2_box_members.box_id
          and i.invitee_id = (select auth.uid())
          and (
            i.status = 'accepted'
            or (
              i.status = 'pending'
              and (
                b.require_admin_approval = false
                or exists (
                  select 1 from public.v2_box_members adm
                  where adm.box_id = i.box_id
                    and adm.user_id = i.inviter_id
                    and adm.role = 'admin'
                )
              )
            )
          )
      )
    )
    or exists (
      select 1 from public.v2_box_members adm
      where adm.box_id = public.v2_box_members.box_id
        and adm.user_id = (select auth.uid())
        and adm.role = 'admin'
    )
  );

-- Prevent editing or deleting Messenger-style system join/leave messages
alter policy "v2_messages_update" on public.v2_box_messages
  using ((select auth.uid()) = user_id and msg_type = 'user')
  with check ((select auth.uid()) = user_id and msg_type = 'user');

alter policy "v2_messages_delete" on public.v2_box_messages
  using ((select auth.uid()) = user_id and msg_type = 'user');

-- RPC for Box Admin to Approve or Reject an Invite Request
create or replace function public.v2_approve_box_invite(target_invite_id uuid, approve boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_inv record;
  v_box_name text;
begin
  if v_caller is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  select id, box_id, inviter_id, invitee_id, status
  into v_inv
  from public.v2_box_invites
  where id = target_invite_id;

  if not found then
    raise exception 'Invite request not found.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.v2_box_members m
    where m.box_id = v_inv.box_id
      and m.user_id = v_caller
      and m.role = 'admin'
  ) then
    raise exception 'Only the Box Admin can approve or decline join requests.' using errcode = 'P0001';
  end if;

  select name into v_box_name from public.v2_boxes where id = v_inv.box_id;

  if approve then
    update public.v2_box_invites
    set status = 'accepted',
        awaiting_admin_approval = false
    where id = target_invite_id;

    insert into public.v2_box_members (box_id, user_id, role)
    values (v_inv.box_id, v_inv.invitee_id, 'member')
    on conflict (box_id, user_id) do nothing;

    if v_inv.invitee_id <> v_caller then
      insert into public.v2_notifications (recipient_id, actor_id, type, box_id, summary)
      values (
        v_inv.invitee_id,
        v_caller,
        'box_accept',
        v_inv.box_id,
        '🎉 Admin approved your request to join "' || coalesce(v_box_name, 'the Box') || '"!'
      );
    end if;

    return jsonb_build_object('ok', true, 'approved', true);
  else
    update public.v2_box_invites
    set status = 'declined',
        awaiting_admin_approval = false
    where id = target_invite_id;

    return jsonb_build_object('ok', true, 'approved', false);
  end if;
end;
$$;

revoke all on function public.v2_approve_box_invite(uuid, boolean) from public, anon;
grant execute on function public.v2_approve_box_invite(uuid, boolean) to authenticated, service_role;

-- Messenger-style Join / Leave System Message Trigger on v2_box_members
create or replace function private.v2_log_box_member_join_leave()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_show_msgs boolean;
  v_created_by uuid;
  v_username text;
begin
  if tg_op = 'INSERT' then
    select show_join_leave_msgs, created_by
    into v_show_msgs, v_created_by
    from public.v2_boxes
    where id = new.box_id;

    if coalesce(v_show_msgs, true) and (new.role <> 'admin' or new.user_id <> v_created_by) then
      select username into v_username from public.v2_profiles where id = new.user_id;
      insert into public.v2_box_messages (box_id, user_id, content, msg_type)
      values (
        new.box_id,
        new.user_id,
        '👋 ' || coalesce(v_username, 'A chef') || ' joined the Box',
        'system'
      );
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    select show_join_leave_msgs
    into v_show_msgs
    from public.v2_boxes
    where id = old.box_id;

    if found and coalesce(v_show_msgs, true) then
      select username into v_username from public.v2_profiles where id = old.user_id;
      if found then
        insert into public.v2_box_messages (box_id, user_id, content, msg_type)
        values (
          old.box_id,
          old.user_id,
          '🚪 ' || coalesce(v_username, 'A chef') || ' left the Box',
          'system'
        );
      end if;
    end if;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function private.v2_log_box_member_join_leave() from public, anon, authenticated;

create or replace trigger trg_v2_box_member_join_leave
after insert or delete on public.v2_box_members
for each row execute function private.v2_log_box_member_join_leave();

-- 3. 24h Crisps: Box-Mates-Only Visibility + Media Rotate/Zoom/Pan Transform + Music Track
alter table public.v2_crisps
  add column if not exists media_transform jsonb not null default '{"zoom":1,"rotate":0,"x":0,"y":0}'::jsonb,
  add column if not exists music_track jsonb;

alter policy "v2_crisps_select_active" on public.v2_crisps
  using (
    expires_at > now()
    and (
      user_id = (select auth.uid())
      or exists (
        select 1
        from public.v2_box_members m_me
        join public.v2_box_members m_them on m_them.box_id = m_me.box_id
        where m_me.user_id = (select auth.uid())
          and m_them.user_id = public.v2_crisps.user_id
      )
    )
  );

-- 4. Posts: Photo Protection Shield & Image Focus Point
alter table public.v2_posts
  add column if not exists protect_media boolean not null default false,
  add column if not exists image_focus jsonb not null default '{"x":50,"y":50,"zoom":1}'::jsonb;

-- 5. Multi-Table Security Content & Active-Account Gate Trigger
create or replace function private.v2_security_content_gate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb;
  v_msg_type text;
  v_content text;
  v_line_count int;
  v_url_count int;
begin
  if current_setting('role', true) not in ('anon', 'authenticated') then
    return new;
  end if;

  v_row := to_jsonb(new);
  v_msg_type := coalesce(v_row->>'msg_type', 'user');

  if tg_table_name = 'v2_box_messages' and v_msg_type = 'system' then
    return new;
  end if;

  perform private.v2_assert_account_active(new.user_id);

  v_content := v_row->>'content';
  if v_content is not null then
    if tg_table_name = 'v2_posts' and char_length(v_content) > 4000 then
      raise exception 'Security Gate: Post text is too large (max 4,000 characters).' using errcode = 'P0001';
    end if;

    if v_content ~ '(.)\1{35,}' then
      raise exception 'Security Gate: Excessive repeated characters detected (anti-spam filter).' using errcode = 'P0001';
    end if;

    if v_content ~ '[\u0300-\u036f]{6,}' then
      raise exception 'Security Gate: Corrupted or Zalgo flood text blocked.' using errcode = 'P0001';
    end if;

    v_line_count := coalesce(array_length(string_to_array(v_content, E'\n'), 1), 1);
    if v_line_count > 34 then
      raise exception 'Security Gate: Too many line breaks in a single message (anti-wall filter).' using errcode = 'P0001';
    end if;

    select count(*) into v_url_count
    from regexp_matches(v_content, 'https?://', 'gi');

    if coalesce(v_url_count, 0) > 6 then
      raise exception 'Security Gate: Too many links in a single post (maximum 6 links).' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.v2_security_content_gate() from public, anon, authenticated;

create or replace trigger trg_v2_security_gate_posts
before insert or update on public.v2_posts
for each row execute function private.v2_security_content_gate();

create or replace trigger trg_v2_security_gate_comments
before insert or update on public.v2_comments
for each row execute function private.v2_security_content_gate();

create or replace trigger trg_v2_security_gate_messages
before insert or update on public.v2_box_messages
for each row execute function private.v2_security_content_gate();

create or replace trigger trg_v2_security_gate_crisps
before insert on public.v2_crisps
for each row execute function private.v2_security_content_gate();

-- 6. Moderation Warning Notices (Realtime Alerts to Users) & Analytics Events
create table if not exists public.v2_moderation_notices (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.v2_profiles(id) on delete cascade,
  severity text not null default 'warning' check (severity in ('warning', 'suspension', 'info')),
  title text not null check (char_length(title) <= 120),
  message text not null check (char_length(message) <= 1000),
  acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists v2_mod_notices_recipient_idx
  on public.v2_moderation_notices (recipient_id, acknowledged_at, created_at desc);

alter table public.v2_moderation_notices enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_moderation_notices' and policyname = 'v2_mod_notices_select_own'
  ) then
    create policy "v2_mod_notices_select_own"
      on public.v2_moderation_notices
      for select
      to authenticated
      using ((select auth.uid()) = recipient_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_moderation_notices' and policyname = 'v2_mod_notices_ack_own'
  ) then
    create policy "v2_mod_notices_ack_own"
      on public.v2_moderation_notices
      for update
      to authenticated
      using ((select auth.uid()) = recipient_id)
      with check ((select auth.uid()) = recipient_id);
  end if;
end $$;

grant select, update on public.v2_moderation_notices to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'v2_moderation_notices'
  ) then
    alter publication supabase_realtime add table public.v2_moderation_notices;
  end if;
end $$;

create table if not exists public.v2_analytics_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.v2_profiles(id) on delete set null,
  session_key text not null check (char_length(session_key) between 4 and 80),
  event_type text not null check (event_type in ('page_view', 'session_start', 'post_cook', 'crisp_share', 'box_chat', 'alur_dom_call')),
  page_path text check (page_path is null or char_length(page_path) <= 80),
  device_type text not null default 'desktop' check (device_type in ('desktop', 'mobile', 'tablet')),
  created_at timestamptz not null default now()
);

create index if not exists v2_analytics_created_idx on public.v2_analytics_events (created_at desc);
create index if not exists v2_analytics_user_idx on public.v2_analytics_events (user_id, created_at desc);

alter table public.v2_analytics_events enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_analytics_events' and policyname = 'v2_analytics_insert_client'
  ) then
    create policy "v2_analytics_insert_client"
      on public.v2_analytics_events
      for insert
      to anon, authenticated
      with check (user_id is null or user_id = (select auth.uid()));
  end if;
end $$;

grant insert on public.v2_analytics_events to anon, authenticated;

-- 7. Private Zero-Trust Admin Vault, IP/Email Bans, IP History, & Audit Log
create table if not exists private.v2_admin_vault (
  admin_user_id uuid primary key references auth.users(id) on delete cascade,
  pin_salt text not null,
  pin_hash text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table private.v2_admin_vault enable row level security;

create table if not exists private.v2_banned_entities (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('email', 'ip_hash', 'user_id')),
  entity_value text not null,
  reason text not null default 'Permanent restriction by platform administrator',
  target_label text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (entity_type, entity_value)
);

create index if not exists v2_banned_lookup_idx on private.v2_banned_entities (entity_type, entity_value);
alter table private.v2_banned_entities enable row level security;

create table if not exists private.v2_user_ip_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  ip_hash text not null,
  ip_masked text,
  user_agent text,
  last_seen_at timestamptz not null default now(),
  primary key (user_id, ip_hash)
);

create index if not exists v2_user_ip_log_hash_idx on private.v2_user_ip_log (ip_hash);
alter table private.v2_user_ip_log enable row level security;

create table if not exists private.v2_admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_email text not null,
  action text not null,
  target_info text,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists v2_admin_audit_created_idx on private.v2_admin_audit_log (created_at desc);
alter table private.v2_admin_audit_log enable row level security;

revoke all on all tables in schema private from public, anon, authenticated;

-- 8. Service-Role-Only Security & Admin Helper RPCs (Never callable by anon/authenticated!)
create or replace function public.v2_service_check_access_gate(
  p_email text default null,
  p_ip_hash text default null,
  p_user_id uuid default null,
  p_ip_masked text default null,
  p_user_agent text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ban record;
  v_prof record;
begin
  if p_user_id is not null and p_ip_hash is not null and length(p_ip_hash) > 8 then
    insert into private.v2_user_ip_log (user_id, ip_hash, ip_masked, user_agent, last_seen_at)
    values (p_user_id, p_ip_hash, left(coalesce(p_ip_masked, ''), 48), left(coalesce(p_user_agent, ''), 180), now())
    on conflict (user_id, ip_hash) do update
      set ip_masked = excluded.ip_masked,
          user_agent = excluded.user_agent,
          last_seen_at = now();
  end if;

  if p_ip_hash is not null then
    select reason into v_ban
    from private.v2_banned_entities
    where entity_type = 'ip_hash' and entity_value = p_ip_hash and is_active = true
    limit 1;
    if found then
      return jsonb_build_object('blocked', true, 'kind', 'ip_ban', 'reason', v_ban.reason);
    end if;
  end if;

  if p_email is not null and length(btrim(p_email)) > 0 then
    select reason into v_ban
    from private.v2_banned_entities
    where entity_type = 'email' and entity_value = lower(btrim(p_email)) and is_active = true
    limit 1;
    if found then
      return jsonb_build_object('blocked', true, 'kind', 'email_ban', 'reason', v_ban.reason);
    end if;
  end if;

  if p_user_id is not null then
    select reason into v_ban
    from private.v2_banned_entities
    where entity_type = 'user_id' and entity_value = p_user_id::text and is_active = true
    limit 1;
    if found then
      return jsonb_build_object('blocked', true, 'kind', 'user_ban', 'reason', v_ban.reason);
    end if;

    select is_banned, ban_reason, is_suspended, suspended_until, suspension_reason
    into v_prof
    from public.v2_profiles
    where id = p_user_id;

    if found then
      if coalesce(v_prof.is_banned, false) then
        return jsonb_build_object('blocked', true, 'kind', 'user_ban', 'reason', coalesce(v_prof.ban_reason, 'Account permanently banned.'));
      end if;
      if coalesce(v_prof.is_suspended, false) and (v_prof.suspended_until is null or v_prof.suspended_until > now()) then
        return jsonb_build_object(
          'blocked', true,
          'kind', 'suspended',
          'reason', coalesce(v_prof.suspension_reason, 'Account suspended by administrator.'),
          'suspended_until', v_prof.suspended_until
        );
      end if;
    end if;
  end if;

  return jsonb_build_object('blocked', false);
end;
$$;

revoke all on function public.v2_service_check_access_gate(text, text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.v2_service_check_access_gate(text, text, uuid, text, text) to service_role;

create or replace function public.v2_service_admin_vault_op(
  p_op text,
  p_admin_id uuid,
  p_salt text default null,
  p_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row private.v2_admin_vault%rowtype;
begin
  select * into v_row from private.v2_admin_vault where admin_user_id = p_admin_id;

  if p_op = 'status' then
    return jsonb_build_object(
      'configured', found,
      'pin_salt', v_row.pin_salt,
      'pin_hash', v_row.pin_hash,
      'failed_attempts', coalesce(v_row.failed_attempts, 0),
      'locked_until', v_row.locked_until
    );
  elsif p_op = 'set' then
    insert into private.v2_admin_vault (admin_user_id, pin_salt, pin_hash, failed_attempts, locked_until, updated_at)
    values (p_admin_id, p_salt, p_hash, 0, null, now())
    on conflict (admin_user_id) do update
      set pin_salt = excluded.pin_salt,
          pin_hash = excluded.pin_hash,
          failed_attempts = 0,
          locked_until = null,
          updated_at = now();
    return jsonb_build_object('ok', true);
  elsif p_op = 'fail' then
    update private.v2_admin_vault
    set failed_attempts = failed_attempts + 1,
        locked_until = case when failed_attempts + 1 >= 5 then now() + interval '10 minutes' else locked_until end,
        updated_at = now()
    where admin_user_id = p_admin_id;
    return jsonb_build_object('ok', true);
  elsif p_op = 'reset_fails' then
    update private.v2_admin_vault
    set failed_attempts = 0,
        locked_until = null
    where admin_user_id = p_admin_id;
    return jsonb_build_object('ok', true);
  end if;

  return jsonb_build_object('ok', false);
end;
$$;

revoke all on function public.v2_service_admin_vault_op(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.v2_service_admin_vault_op(text, uuid, text, text) to service_role;

create or replace function public.v2_service_admin_ban_op(
  p_op text,
  p_entity_type text default null,
  p_entity_value text default null,
  p_reason text default null,
  p_target_label text default null,
  p_ban_id uuid default null,
  p_user_id uuid default null,
  p_admin_email text default null,
  p_audit_action text default null,
  p_audit_target text default null,
  p_admin_ip_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bans jsonb;
  v_ips jsonb;
  v_audits jsonb;
begin
  if p_audit_action is not null and p_admin_email is not null then
    insert into private.v2_admin_audit_log (admin_email, action, target_info, ip_hash)
    values (p_admin_email, p_audit_action, p_audit_target, p_admin_ip_hash);
  end if;

  if p_op = 'list' then
    select coalesce(jsonb_agg(row_to_json(b) order by b.created_at desc), '[]'::jsonb)
    into v_bans
    from private.v2_banned_entities b
    where b.is_active = true;

    select coalesce(jsonb_agg(row_to_json(i) order by i.last_seen_at desc), '[]'::jsonb)
    into v_ips
    from (select user_id, ip_hash, ip_masked, user_agent, last_seen_at from private.v2_user_ip_log order by last_seen_at desc limit 500) i;

    select coalesce(jsonb_agg(row_to_json(a) order by a.created_at desc), '[]'::jsonb)
    into v_audits
    from (select id, admin_email, action, target_info, created_at from private.v2_admin_audit_log order by created_at desc limit 100) a;

    return jsonb_build_object('bans', v_bans, 'ip_logs', v_ips, 'audit_logs', v_audits);
  elsif p_op = 'add_ban' then
    insert into private.v2_banned_entities (entity_type, entity_value, reason, target_label, is_active)
    values (p_entity_type, lower(btrim(p_entity_value)), coalesce(p_reason, 'Banned by Super Admin'), p_target_label, true)
    on conflict (entity_type, entity_value) do update
      set reason = excluded.reason,
          target_label = coalesce(excluded.target_label, private.v2_banned_entities.target_label),
          is_active = true,
          created_at = now();
    return jsonb_build_object('ok', true);
  elsif p_op = 'ban_user_ips' then
    insert into private.v2_banned_entities (entity_type, entity_value, reason, target_label, is_active)
    select 'ip_hash', ip_hash, coalesce(p_reason, 'IP banned by Super Admin'), coalesce(p_target_label, ip_masked), true
    from private.v2_user_ip_log
    where user_id = p_user_id
    on conflict (entity_type, entity_value) do update
      set reason = excluded.reason,
          is_active = true,
          created_at = now();
    return jsonb_build_object('ok', true);
  elsif p_op = 'unban' then
    update private.v2_banned_entities
    set is_active = false
    where id = p_ban_id;
    return jsonb_build_object('ok', true);
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.v2_service_admin_ban_op(text, text, text, text, text, uuid, uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.v2_service_admin_ban_op(text, text, text, text, text, uuid, uuid, text, text, text, text) to service_role;

-- 9. Stamp immutable super_admin claim in raw_app_meta_data for frogslayergoesheaven@gmail.com
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "super_admin"}'::jsonb
where lower(email) = 'frogslayergoesheaven@gmail.com';
