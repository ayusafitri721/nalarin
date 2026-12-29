-- ---------------------------------------------------------------------------
-- Onboarding: ambil kampus UPN dari pendaftaran user yang sedang login.
-- Aman: hanya mengembalikan data milik email yang sama dengan JWT login,
-- sehingga tidak bisa dipakai untuk menebak pendaftaran orang lain.
-- ---------------------------------------------------------------------------
create or replace function public.get_registration_onboarding(p_email text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_auth_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_registration public.registrations%rowtype;
begin
  -- Hanya boleh untuk email yang sama dengan akun yang login.
  if v_email = '' or v_email <> v_auth_email then
    return jsonb_build_object('found', false);
  end if;

  select * into v_registration
  from public.registrations r
  where lower(r.email) = v_email
    and nullif(trim(coalesce(r.target_university, '')), '') <> ''
  order by r.created_at desc
  limit 1;

  if not found then
    return jsonb_build_object('found', false);
  end if;

  return jsonb_build_object(
    'found', true,
    'target_university', v_registration.target_university,
    'target_study_program', v_registration.target_study_program,
    'registration_number', v_registration.registration_number
  );
end;
$$;

revoke all on function public.get_registration_onboarding(text) from public;
grant execute on function public.get_registration_onboarding(text) to authenticated;
