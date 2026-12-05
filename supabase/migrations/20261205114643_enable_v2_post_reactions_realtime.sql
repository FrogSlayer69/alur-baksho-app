-- Allow signed-in clients to receive reaction row changes for live Home feed ranking.
-- Row visibility remains controlled by the existing v2_reactions_select RLS policy.
alter publication supabase_realtime add table public.v2_post_reactions;
