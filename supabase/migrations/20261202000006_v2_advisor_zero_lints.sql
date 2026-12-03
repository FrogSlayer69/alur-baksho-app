-- Migration 6: Switch v2_approve_box_invite to SECURITY INVOKER and add explicit service_role policies on private tables

alter function public.v2_approve_box_invite(uuid, boolean) security invoker;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'v2_admin_vault' and policyname = 'v2_admin_vault_service_only') then
    create policy "v2_admin_vault_service_only" on private.v2_admin_vault for all to service_role using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'v2_banned_entities' and policyname = 'v2_banned_entities_service_only') then
    create policy "v2_banned_entities_service_only" on private.v2_banned_entities for all to service_role using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'v2_user_ip_log' and policyname = 'v2_user_ip_log_service_only') then
    create policy "v2_user_ip_log_service_only" on private.v2_user_ip_log for all to service_role using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'private' and tablename = 'v2_admin_audit_log' and policyname = 'v2_admin_audit_log_service_only') then
    create policy "v2_admin_audit_log_service_only" on private.v2_admin_audit_log for all to service_role using (true) with check (true);
  end if;
end $$;
