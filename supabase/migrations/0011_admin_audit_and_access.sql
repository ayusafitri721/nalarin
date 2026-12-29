-- Log audit global terpusat + satu sumber daftar admin (public.admin_emails).
-- Jalankan setelah 0006_registrations.sql dan 0008_payment_gateway.sql.

create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs(created_at desc);
create index if not exists admin_audit_logs_entity_idx on public.admin_audit_logs(entity_type, created_at desc);

create or replace function public.admin_list_audit_logs(
  p_limit integer default 25,
  p_offset integer default 0,
  p_action text default null,
  p_entity_type text default null,
  p_actor text default null
)
returns table (
  id uuid,
  registration_id uuid,
  actor_email text,
  entity_type text,
  entity_id text,
  action text,
  note text,
  metadata jsonb,
  created_at timestamptz,
  registration_number text,
  registration_name text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  return query
    select
      l.id,
      l.registration_id,
      l.actor_email,
      l.entity_type,
      l.entity_id,
      l.action,
      l.note,
      l.metadata,
      l.created_at,
      r.registration_number,
      r.full_name
    from public.admin_audit_logs l
    left join public.registrations r on r.id = l.registration_id
    where (nullif(trim(coalesce(p_action, '')), '') is null or l.action = upper(trim(p_action)))
      and (nullif(trim(coalesce(p_entity_type, '')), '') is null or l.entity_type = trim(p_entity_type))
      and (nullif(trim(coalesce(p_actor, '')), '') is null or l.actor_email ilike '%' || trim(p_actor) || '%')
    order by l.created_at desc, l.id desc
    limit v_limit offset v_offset;
end;
$$;

create or replace function public.admin_get_access()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_emails text[];
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  select coalesce(array_agg(email order by email), array[]::text[])
  into v_emails
  from public.admin_emails;

  return jsonb_build_object(
    'isAdmin', true,
    'role', 'Administrator',
    'emails', to_jsonb(v_emails)
  );
end;
$$;

revoke all on function public.admin_list_audit_logs(integer, integer, text, text, text) from public, anon;
grant execute on function public.admin_list_audit_logs(integer, integer, text, text, text) to authenticated;

revoke all on function public.admin_get_access() from public, anon;
grant execute on function public.admin_get_access() to authenticated;
