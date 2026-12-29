-- Tambah filter rentang tanggal pada RPC log audit admin.
-- Jalankan setelah 0011_admin_audit_and_access.sql.

drop function if exists public.admin_list_audit_logs(integer, integer, text, text, text);

create or replace function public.admin_list_audit_logs(
  p_limit integer default 25,
  p_offset integer default 0,
  p_action text default null,
  p_entity_type text default null,
  p_actor text default null,
  p_from timestamptz default null,
  p_to timestamptz default null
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
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 500);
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
      and (p_from is null or l.created_at >= p_from)
      and (p_to is null or l.created_at < p_to)
    order by l.created_at desc, l.id desc
    limit v_limit offset v_offset;
end;
$$;

revoke all on function public.admin_list_audit_logs(integer, integer, text, text, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_list_audit_logs(integer, integer, text, text, text, timestamptz, timestamptz) to authenticated;
