-- Cek ketersediaan email untuk pendaftaran baru.
-- Jalankan setelah 0008_payment_gateway.sql.

create or replace function public.check_registration_email_available(p_email text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if v_email = '' then
    return true;
  end if;
  return not exists (
    select 1 from public.registrations r
    where lower(r.email) = v_email
      and r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
  );
end;
$$;

revoke all on function public.check_registration_email_available(text) from public;
grant execute on function public.check_registration_email_available(text) to anon, authenticated;

notify pgrst, 'reload schema';
