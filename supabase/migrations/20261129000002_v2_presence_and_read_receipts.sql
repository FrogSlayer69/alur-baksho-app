-- Alur Baksho V2 Migration 2: Online Presence (`last_seen_at`), Read Receipt Privacy (`read_receipts_enabled`),
-- and Messenger-Style Seen/Unseen Receipts (`v2_box_chat_reads`).

alter table public.v2_profiles
  add column if not exists last_seen_at timestamptz not null default now(),
  add column if not exists read_receipts_enabled boolean not null default true;

create index if not exists v2_profiles_last_seen_idx on public.v2_profiles (last_seen_at desc);

create table if not exists public.v2_box_chat_reads (
  box_id uuid not null references public.v2_boxes(id) on delete cascade,
  user_id uuid not null references public.v2_profiles(id) on delete cascade,
  last_read_message_id uuid references public.v2_box_messages(id) on delete set null,
  last_read_at timestamptz not null default now(),
  primary key (box_id, user_id)
);

create index if not exists v2_box_chat_reads_user_idx on public.v2_box_chat_reads (user_id);
create index if not exists v2_box_chat_reads_last_msg_idx on public.v2_box_chat_reads (last_read_message_id);

alter table public.v2_box_chat_reads enable row level security;

create policy "v2_chat_reads_select" on public.v2_box_chat_reads
  for select to authenticated
  using (
    exists (
      select 1 from public.v2_box_members m
      where m.box_id = v2_box_chat_reads.box_id
        and m.user_id = (select auth.uid())
    )
    and (
      user_id = (select auth.uid())
      or exists (
        select 1 from public.v2_profiles pr
        where pr.id = v2_box_chat_reads.user_id
          and pr.read_receipts_enabled = true
      )
    )
  );

create policy "v2_chat_reads_insert" on public.v2_box_chat_reads
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.v2_box_members m
      where m.box_id = v2_box_chat_reads.box_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "v2_chat_reads_update" on public.v2_box_chat_reads
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "v2_chat_reads_delete" on public.v2_box_chat_reads
  for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.v2_box_chat_reads to authenticated;

alter publication supabase_realtime add table public.v2_box_chat_reads;
alter publication supabase_realtime add table public.v2_profiles;
