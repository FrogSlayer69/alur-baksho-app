-- Migration 4: 24h Crisps (Stories), Box Chat Edit/Bump, Comment Likes, & Throw Alu Poke Subtypes

-- 1. Notification subtypes ('alu_poke', 'crisp_react', 'chat_bump')
alter table public.v2_notifications
  add column if not exists subtype text
  check (subtype is null or subtype in ('alu_poke', 'crisp_react', 'chat_bump'));

-- 2. Box Chat message editing & bumping support + full realtime replica identity
alter table public.v2_box_messages
  add column if not exists edited_at timestamptz;

alter table public.v2_box_messages
  add column if not exists bumped_from_id uuid references public.v2_box_messages(id) on delete set null;

alter table public.v2_box_messages replica identity full;

grant update on public.v2_box_messages to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_box_messages' and policyname = 'v2_messages_update'
  ) then
    create policy "v2_messages_update"
      on public.v2_box_messages
      for update
      to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;
end $$;

-- 3. Comment Likes (for ranking top 2 previewed comments by most reacted / most recent)
create table if not exists public.v2_comment_likes (
  comment_id uuid not null references public.v2_comments(id) on delete cascade,
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index if not exists v2_comment_likes_user_idx on public.v2_comment_likes (user_id);

alter table public.v2_comment_likes enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_comment_likes' and policyname = 'v2_comment_likes_select'
  ) then
    create policy "v2_comment_likes_select"
      on public.v2_comment_likes
      for select
      to authenticated
      using (exists (select 1 from public.v2_comments c where c.id = comment_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_comment_likes' and policyname = 'v2_comment_likes_insert'
  ) then
    create policy "v2_comment_likes_insert"
      on public.v2_comment_likes
      for insert
      to authenticated
      with check ((select auth.uid()) = user_id and exists (select 1 from public.v2_comments c where c.id = comment_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_comment_likes' and policyname = 'v2_comment_likes_delete'
  ) then
    create policy "v2_comment_likes_delete"
      on public.v2_comment_likes
      for delete
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end $$;

grant select, insert, delete on public.v2_comment_likes to authenticated;

-- 4. 24-Hour Ephemeral Potato Crisps (Facebook-style Stories with Stickers & Text Overlays)
create table if not exists public.v2_crisps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  image_url text,
  bg_preset text not null default 'sunset-roast' check (char_length(bg_preset) <= 40),
  image_fit text not null default 'cover' check (image_fit in ('cover', 'contain')),
  overlays jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
    check (expires_at <= created_at + interval '24 hours 5 minutes')
);

create index if not exists v2_crisps_expires_idx on public.v2_crisps (expires_at desc, created_at desc);
create index if not exists v2_crisps_user_created_idx on public.v2_crisps (user_id, created_at desc);

alter table public.v2_crisps enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_crisps' and policyname = 'v2_crisps_select_active'
  ) then
    create policy "v2_crisps_select_active"
      on public.v2_crisps
      for select
      to authenticated
      using (expires_at > now());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_crisps' and policyname = 'v2_crisps_insert_own'
  ) then
    create policy "v2_crisps_insert_own"
      on public.v2_crisps
      for insert
      to authenticated
      with check ((select auth.uid()) = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'v2_crisps' and policyname = 'v2_crisps_delete_own'
  ) then
    create policy "v2_crisps_delete_own"
      on public.v2_crisps
      for delete
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end $$;

grant select, insert, delete on public.v2_crisps to authenticated;

create or replace function private.v2_guard_crisps_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active_count int;
  v_last_at timestamptz;
begin
  select count(*), max(created_at)
  into v_active_count, v_last_at
  from public.v2_crisps
  where user_id = new.user_id
    and expires_at > now();

  if v_last_at is not null and v_last_at > now() - interval '6 seconds' then
    raise exception 'Baksho Shield: Wait a few seconds before frying another Crisp!'
      using errcode = 'P0001';
  end if;

  if v_active_count >= 12 then
    raise exception 'Baksho Shield: You already have 12 active Crisps in the last 24 hours.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.v2_guard_crisps_insert() from public, anon, authenticated;

create or replace trigger trg_v2_guard_crisps_insert
before insert on public.v2_crisps
for each row execute function private.v2_guard_crisps_insert();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'v2_crisps'
  ) then
    alter publication supabase_realtime add table public.v2_crisps;
  end if;
end $$;
