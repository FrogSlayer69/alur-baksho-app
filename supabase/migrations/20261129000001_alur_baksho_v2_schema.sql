-- Alur Baksho V2 Complete PostgreSQL + RLS + Storage + Realtime Schema
-- Run inside the Supabase SQL Editor (or via `supabase db push`) when setting up a fresh Supabase project.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.auto_confirm_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;
revoke all on function private.auto_confirm_user() from public, anon, authenticated;

drop trigger if exists before_auth_user_auto_confirm on auth.users;
create trigger before_auth_user_auto_confirm
before insert on auth.users
for each row execute function private.auto_confirm_user();

create table if not exists public.v2_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(btrim(username)) between 2 and 60),
  avatar_url text,
  rizz text not null default '' check (char_length(rizz) <= 280),
  created_at timestamptz not null default now()
);

create or replace function private.handle_new_v2_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
  requested_rizz text;
begin
  requested_username := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'username'), ''), split_part(coalesce(new.email, 'member'), '@', 1));
  requested_username := left(requested_username, 60);
  if char_length(requested_username) < 3 then
    requested_username := 'Member';
  end if;
  requested_rizz := left(coalesce(btrim(new.raw_user_meta_data ->> 'rizz'), ''), 280);

  insert into public.v2_profiles (id, username, avatar_url, rizz)
  values (
    new.id,
    left(requested_username, 60),
    nullif(new.raw_user_meta_data ->> 'user_image_url', ''),
    requested_rizz
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_v2_user() from public, anon, authenticated;

drop trigger if exists on_auth_v2_user_created on auth.users;
create trigger on_auth_v2_user_created
after insert on auth.users
for each row execute function private.handle_new_v2_user();

create table if not exists public.v2_boxes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 50),
  description text not null default '' check (char_length(description) <= 300),
  accent_emoji text not null default '🥔' check (char_length(accent_emoji) <= 16),
  created_by uuid not null references public.v2_profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.v2_box_members (
  box_id uuid not null references public.v2_boxes(id) on delete cascade,
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (box_id, user_id)
);

create table if not exists public.v2_box_invites (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references public.v2_boxes(id) on delete cascade,
  inviter_id uuid not null references public.v2_profiles(id) on delete cascade,
  invitee_id uuid not null references public.v2_profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (box_id, invitee_id)
);

create table if not exists public.v2_recent_boxes (
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  box_id uuid not null references public.v2_boxes(id) on delete cascade,
  visited_at timestamptz not null default now(),
  primary key (user_id, box_id)
);

create table if not exists public.v2_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  box_id uuid references public.v2_boxes(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  image_url text,
  custom_emojis text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists v2_posts_set_updated_at on public.v2_posts;
create trigger v2_posts_set_updated_at
before update on public.v2_posts
for each row execute function private.set_updated_at();

create table if not exists public.v2_post_reactions (
  post_id uuid not null references public.v2_posts(id) on delete cascade,
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  emoji text not null check (char_length(btrim(emoji)) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.v2_saved_posts (
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  post_id uuid not null references public.v2_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.v2_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.v2_posts(id) on delete cascade,
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  parent_comment_id uuid references public.v2_comments(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.v2_box_messages (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references public.v2_boxes(id) on delete cascade,
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.v2_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.v2_profiles(id) on delete cascade,
  actor_id uuid references public.v2_profiles(id) on delete set null,
  type text not null check (type in ('reaction', 'comment', 'reply', 'box_invite', 'box_accept', 'box_admin')),
  post_id uuid references public.v2_posts(id) on delete cascade,
  box_id uuid references public.v2_boxes(id) on delete cascade,
  invite_id uuid references public.v2_box_invites(id) on delete cascade,
  summary text not null check (char_length(summary) <= 300),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists v2_profiles_username_idx on public.v2_profiles (lower(username));
create index if not exists v2_boxes_created_by_idx on public.v2_boxes (created_by);
create index if not exists v2_box_members_user_idx on public.v2_box_members (user_id);
create index if not exists v2_box_invites_invitee_idx on public.v2_box_invites (invitee_id, status);
create index if not exists v2_box_invites_inviter_idx on public.v2_box_invites (inviter_id);
create index if not exists v2_recent_boxes_visited_idx on public.v2_recent_boxes (user_id, visited_at desc);
create index if not exists v2_posts_box_created_idx on public.v2_posts (box_id, created_at desc);
create index if not exists v2_posts_user_idx on public.v2_posts (user_id);
create index if not exists v2_post_reactions_user_idx on public.v2_post_reactions (user_id);
create index if not exists v2_saved_posts_post_idx on public.v2_saved_posts (post_id);
create index if not exists v2_comments_post_created_idx on public.v2_comments (post_id, created_at asc);
create index if not exists v2_comments_parent_idx on public.v2_comments (parent_comment_id);
create index if not exists v2_comments_user_idx on public.v2_comments (user_id);
create index if not exists v2_box_messages_box_created_idx on public.v2_box_messages (box_id, created_at asc);
create index if not exists v2_box_messages_user_idx on public.v2_box_messages (user_id);
create index if not exists v2_notifications_recipient_created_idx on public.v2_notifications (recipient_id, is_read, created_at desc);

alter table public.v2_profiles enable row level security;
alter table public.v2_boxes enable row level security;
alter table public.v2_box_members enable row level security;
alter table public.v2_box_invites enable row level security;
alter table public.v2_recent_boxes enable row level security;
alter table public.v2_posts enable row level security;
alter table public.v2_post_reactions enable row level security;
alter table public.v2_saved_posts enable row level security;
alter table public.v2_comments enable row level security;
alter table public.v2_box_messages enable row level security;
alter table public.v2_notifications enable row level security;

create policy "v2_profiles_select" on public.v2_profiles for select to anon, authenticated using (true);
create policy "v2_profiles_insert" on public.v2_profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "v2_profiles_update" on public.v2_profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "v2_boxes_select" on public.v2_boxes for select to authenticated using (true);
create policy "v2_boxes_insert" on public.v2_boxes for insert to authenticated with check ((select auth.uid()) = created_by);
create policy "v2_boxes_update" on public.v2_boxes for update to authenticated
  using (exists (select 1 from public.v2_box_members m where m.box_id = id and m.user_id = (select auth.uid()) and m.role = 'admin'))
  with check (exists (select 1 from public.v2_box_members m where m.box_id = id and m.user_id = (select auth.uid()) and m.role = 'admin'));
create policy "v2_boxes_delete" on public.v2_boxes for delete to authenticated
  using (exists (select 1 from public.v2_box_members m where m.box_id = id and m.user_id = (select auth.uid()) and m.role = 'admin'));

create policy "v2_box_members_select" on public.v2_box_members for select to authenticated using (true);
create policy "v2_box_members_insert" on public.v2_box_members for insert to authenticated
  with check (
    (user_id = (select auth.uid()) and role = 'admin' and exists (select 1 from public.v2_boxes b where b.id = box_id and b.created_by = (select auth.uid())))
    or (user_id = (select auth.uid()) and role = 'member' and exists (select 1 from public.v2_box_invites i where i.box_id = v2_box_members.box_id and i.invitee_id = (select auth.uid()) and i.status in ('pending', 'accepted')))
    or exists (select 1 from public.v2_box_members adm where adm.box_id = v2_box_members.box_id and adm.user_id = (select auth.uid()) and adm.role = 'admin')
  );
create policy "v2_box_members_update" on public.v2_box_members for update to authenticated
  using (exists (select 1 from public.v2_box_members adm where adm.box_id = v2_box_members.box_id and adm.user_id = (select auth.uid()) and adm.role = 'admin'))
  with check (true);
create policy "v2_box_members_delete" on public.v2_box_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.v2_box_members adm where adm.box_id = v2_box_members.box_id and adm.user_id = (select auth.uid()) and adm.role = 'admin')
  );

create policy "v2_box_invites_select" on public.v2_box_invites for select to authenticated
  using (
    inviter_id = (select auth.uid())
    or invitee_id = (select auth.uid())
    or exists (select 1 from public.v2_box_members m where m.box_id = v2_box_invites.box_id and m.user_id = (select auth.uid()))
  );
create policy "v2_box_invites_insert" on public.v2_box_invites for insert to authenticated
  with check (
    inviter_id = (select auth.uid())
    and invitee_id <> (select auth.uid())
    and exists (select 1 from public.v2_box_members m where m.box_id = v2_box_invites.box_id and m.user_id = (select auth.uid()))
  );
create policy "v2_box_invites_update" on public.v2_box_invites for update to authenticated
  using (invitee_id = (select auth.uid()) or inviter_id = (select auth.uid()))
  with check (invitee_id = (select auth.uid()) or inviter_id = (select auth.uid()));
create policy "v2_box_invites_delete" on public.v2_box_invites for delete to authenticated
  using (invitee_id = (select auth.uid()) or inviter_id = (select auth.uid()));

create policy "v2_recent_boxes_all" on public.v2_recent_boxes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "v2_posts_select" on public.v2_posts for select to authenticated
  using (
    box_id is null
    or exists (select 1 from public.v2_box_members m where m.box_id = v2_posts.box_id and m.user_id = (select auth.uid()))
  );
create policy "v2_posts_insert" on public.v2_posts for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      box_id is null
      or exists (select 1 from public.v2_box_members m where m.box_id = v2_posts.box_id and m.user_id = (select auth.uid()))
    )
  );
create policy "v2_posts_update" on public.v2_posts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "v2_posts_delete" on public.v2_posts for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "v2_reactions_select" on public.v2_post_reactions for select to authenticated
  using (exists (select 1 from public.v2_posts p where p.id = post_id));
create policy "v2_reactions_insert" on public.v2_post_reactions for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.v2_posts p where p.id = post_id));
create policy "v2_reactions_update" on public.v2_post_reactions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "v2_reactions_delete" on public.v2_post_reactions for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "v2_saved_select" on public.v2_saved_posts for select to authenticated using ((select auth.uid()) = user_id);
create policy "v2_saved_insert" on public.v2_saved_posts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "v2_saved_delete" on public.v2_saved_posts for delete to authenticated using ((select auth.uid()) = user_id);

create policy "v2_comments_select" on public.v2_comments for select to authenticated
  using (exists (select 1 from public.v2_posts p where p.id = post_id));
create policy "v2_comments_insert" on public.v2_comments for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.v2_posts p where p.id = post_id));
create policy "v2_comments_delete" on public.v2_comments for delete to authenticated
  using ((select auth.uid()) = user_id);

create or replace view public.v2_comments_feed
with (security_invoker = true)
as
select
  c.id,
  c.post_id,
  c.parent_comment_id,
  c.content,
  c.is_anonymous,
  c.created_at,
  case when c.is_anonymous then null else c.user_id end as public_user_id,
  case when c.is_anonymous then 'Anonymous Potato' else pr.username end as author_username,
  case when c.is_anonymous then null else pr.avatar_url end as author_avatar,
  (c.user_id = (select auth.uid())) as is_mine
from public.v2_comments c
inner join public.v2_profiles pr on pr.id = c.user_id;

create policy "v2_messages_select" on public.v2_box_messages for select to authenticated
  using (exists (select 1 from public.v2_box_members m where m.box_id = v2_box_messages.box_id and m.user_id = (select auth.uid())));
create policy "v2_messages_insert" on public.v2_box_messages for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.v2_box_members m where m.box_id = v2_box_messages.box_id and m.user_id = (select auth.uid())));
create policy "v2_messages_delete" on public.v2_box_messages for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "v2_notifications_select" on public.v2_notifications for select to authenticated
  using ((select auth.uid()) = recipient_id);
create policy "v2_notifications_insert" on public.v2_notifications for insert to authenticated
  with check ((actor_id is null or (select auth.uid()) = actor_id) and recipient_id <> (select auth.uid()));
create policy "v2_notifications_update" on public.v2_notifications for update to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);
create policy "v2_notifications_delete" on public.v2_notifications for delete to authenticated
  using ((select auth.uid()) = recipient_id);

create or replace function public.v2_assign_box_admin(target_box_id uuid, new_admin_user_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.v2_box_members
    where box_id = target_box_id and user_id = (select auth.uid()) and role = 'admin'
  ) then
    raise exception 'Only the current box admin can assign a new admin.';
  end if;

  if not exists (
    select 1 from public.v2_box_members
    where box_id = target_box_id and user_id = new_admin_user_id
  ) then
    raise exception 'Selected user is not a member of this box.';
  end if;

  update public.v2_box_members
  set role = 'admin'
  where box_id = target_box_id and user_id = new_admin_user_id;

  if new_admin_user_id <> (select auth.uid()) then
    update public.v2_box_members
    set role = 'member'
    where box_id = target_box_id and user_id = (select auth.uid());
  end if;
end;
$$;

grant execute on function public.v2_assign_box_admin(uuid, uuid) to authenticated;

grant select on public.v2_profiles to anon, authenticated;
grant insert, update on public.v2_profiles to authenticated;
grant select, insert, update, delete on public.v2_boxes, public.v2_box_members, public.v2_box_invites, public.v2_recent_boxes, public.v2_posts, public.v2_post_reactions, public.v2_notifications to authenticated;
grant select, insert, delete on public.v2_saved_posts, public.v2_comments, public.v2_box_messages to authenticated;
grant select on public.v2_comments_feed to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'alur-baksho-v2-media',
  'alur-baksho-v2-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "v2_media_public_read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'alur-baksho-v2-media');
create policy "v2_media_auth_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'alur-baksho-v2-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "v2_media_auth_update" on storage.objects for update to authenticated
  using (bucket_id = 'alur-baksho-v2-media' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'alur-baksho-v2-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "v2_media_auth_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'alur-baksho-v2-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

alter publication supabase_realtime add table public.v2_box_messages;
alter publication supabase_realtime add table public.v2_notifications;
