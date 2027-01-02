-- Kota opsional dan pilihan kedua target program studi pada formulir pendaftaran.
-- Jalankan setelah 0007_registration_school_details.sql.

alter table public.registrations
  alter column city drop not null;

alter table public.registrations
  add column if not exists target_study_program_2 text;

create or replace function public.submit_registration(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_full_name text := trim(coalesce(p_payload ->> 'full_name', ''));
  v_email text := lower(trim(coalesce(p_payload ->> 'email', '')));
  v_phone text;
  v_gender text := nullif(upper(trim(coalesce(p_payload ->> 'gender', ''))), '');
  v_date_of_birth date;
  v_school_name text := trim(coalesce(p_payload ->> 'school_name', ''));
  v_education_level text := upper(trim(coalesce(p_payload ->> 'education_level', '')));
  v_education_level_other text := nullif(trim(coalesce(p_payload ->> 'education_level_other', '')), '');
  v_graduation_year integer;
  v_city text := nullif(trim(coalesce(p_payload ->> 'city', '')), '');
  v_city_code text := nullif(trim(coalesce(p_payload ->> 'city_code', '')), '');
  v_school_city text := nullif(trim(coalesce(p_payload ->> 'school_city', '')), '');
  v_school_city_code text := nullif(trim(coalesce(p_payload ->> 'school_city_code', '')), '');
  v_school_npsn text := nullif(trim(coalesce(p_payload ->> 'school_npsn', '')), '');
  v_school_major text := nullif(trim(coalesce(p_payload ->> 'school_major', '')), '');
  v_program_id uuid;
  v_program public.programs%rowtype;
  v_target_university text := trim(coalesce(p_payload ->> 'target_university', ''));
  v_target_study_program text := trim(coalesce(p_payload ->> 'target_study_program', ''));
  v_target_study_program_2 text := trim(coalesce(p_payload ->> 'target_study_program_2', ''));
  v_selection_pathway text := trim(coalesce(p_payload ->> 'selection_pathway', ''));
  v_selection_year integer;
  v_referral_source text := nullif(upper(trim(coalesce(p_payload ->> 'referral_source', ''))), '');
  v_referral_source_other text := nullif(trim(coalesce(p_payload ->> 'referral_source_other', '')), '');
  v_motivation text := nullif(trim(coalesce(p_payload ->> 'motivation', '')), '');
  v_additional_notes text := nullif(trim(coalesce(p_payload ->> 'additional_notes', '')), '');
  v_active_count integer;
  v_seq bigint;
  v_registration_number text;
  v_registration public.registrations%rowtype;
  v_order_id text;
begin
  if v_full_name = '' or length(v_full_name) < 2 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Nama lengkap minimal 2 karakter.');
  end if;

  if v_email = '' or v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Format email tidak valid.');
  end if;

  v_phone := regexp_replace(coalesce(p_payload ->> 'phone', ''), '[^0-9+]', '', 'g');
  if v_phone !~ '^(\+62|62|0)8[1-9][0-9]{6,11}$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Nomor WhatsApp tidak valid.');
  end if;

  if v_gender is not null and v_gender not in ('LAKI_LAKI', 'PEREMPUAN') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Jenis kelamin tidak valid.');
  end if;

  if nullif(trim(coalesce(p_payload ->> 'date_of_birth', '')), '') is not null then
    begin
      v_date_of_birth := (p_payload ->> 'date_of_birth')::date;
    exception when others then
      return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Tanggal lahir tidak valid.');
    end;
  end if;

  if v_school_name = '' or length(v_school_name) < 2 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Asal sekolah wajib diisi.');
  end if;

  if v_education_level not in ('SMA', 'SMK', 'MA', 'GAP_YEAR', 'OTHER') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Jenjang pendidikan tidak valid.');
  end if;

  if v_education_level = 'OTHER' and v_education_level_other is null then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Sebutkan jenjang pendidikan lainnya.');
  end if;

  if coalesce(p_payload ->> 'graduation_year', '') !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Tahun kelulusan tidak valid.');
  end if;
  v_graduation_year := (p_payload ->> 'graduation_year')::integer;

  if v_city_code is not null and v_city_code !~ '^[0-9]{2}\.[0-9]{2}$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Kode kota domisili tidak valid.');
  end if;

  if v_school_city_code is not null and v_school_city_code !~ '^[0-9]{2}\.[0-9]{2}$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Kode kota sekolah tidak valid.');
  end if;

  begin
    v_program_id := (p_payload ->> 'program_id')::uuid;
  exception when others then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Program yang dipilih tidak valid.');
  end;

  if v_target_university = '' or length(v_target_university) < 2 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Target universitas wajib diisi.');
  end if;

  if v_target_study_program = '' or length(v_target_study_program) < 2 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Target program studi wajib diisi.');
  end if;

  if v_target_study_program_2 = '' or length(v_target_study_program_2) < 2 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Target program studi pilihan 2 wajib diisi.');
  end if;

  if lower(v_target_study_program_2) = lower(v_target_study_program) then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Target program studi pilihan 2 harus berbeda dari pilihan 1.');
  end if;

  if v_selection_pathway = '' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Jalur seleksi wajib dipilih.');
  end if;

  if coalesce(p_payload ->> 'selection_year', '') !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Tahun seleksi tidak valid.');
  end if;
  v_selection_year := (p_payload ->> 'selection_year')::integer;
  if v_selection_year < (extract(year from now())::integer - 1) or v_selection_year > (extract(year from now())::integer + 5) then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Tahun seleksi tidak valid.');
  end if;

  if v_referral_source is not null and v_referral_source not in ('INSTAGRAM', 'TIKTOK', 'TEMAN', 'SEKOLAH', 'WEBSITE', 'OTHER') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Sumber informasi tidak valid.');
  end if;

  if v_referral_source = 'OTHER' and v_referral_source_other is null then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Sebutkan dari mana kamu mengetahui Evenlyns.');
  end if;

  perform pg_advisory_xact_lock(hashtext(v_email));

  if exists (
    select 1 from public.registrations r
    where lower(r.email) = v_email
      and r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
  ) then
    return jsonb_build_object(
      'ok', false,
      'code', 'EMAIL_EXISTS',
      'message', 'Email ini sudah terdaftar. Gunakan email lain atau cek status pendaftaranmu.'
    );
  end if;

  select * into v_program
  from public.programs p
  where p.id = v_program_id
  for update;

  if not found or v_program.status <> 'ACTIVE' then
    return jsonb_build_object(
      'ok', false,
      'code', 'PROGRAM_INACTIVE',
      'message', 'Program yang dipilih sedang tidak tersedia.'
    );
  end if;

  select count(*)::integer into v_active_count
  from public.registrations r
  where r.program_id = v_program.id
    and r.registration_status in ('PENDING_PAYMENT', 'COMPLETED');

  if v_program.quota <= 0 or v_active_count >= v_program.quota then
    return jsonb_build_object(
      'ok', false,
      'code', 'QUOTA_FULL',
      'message', 'Kuota program sudah penuh.'
    );
  end if;

  insert into public.registration_counters (year, last_number)
  values (v_selection_year, 1)
  on conflict (year) do update
    set last_number = public.registration_counters.last_number + 1
  returning last_number into v_seq;

  v_registration_number := 'EVL-' || v_selection_year::text || '-' || lpad(v_seq::text, 6, '0');

  begin
    insert into public.registrations (
      registration_number,
      full_name,
      email,
      phone,
      gender,
      date_of_birth,
      school_name,
      education_level,
      education_level_other,
      graduation_year,
      city,
      city_code,
      school_city,
      school_city_code,
      school_npsn,
      school_major,
      program_id,
      program_name_snapshot,
      program_price_snapshot,
      program_duration_snapshot,
      target_university,
      target_study_program,
      target_study_program_2,
      selection_pathway,
      selection_year,
      referral_source,
      referral_source_other,
      motivation,
      additional_notes,
      registration_status,
      payment_status,
      account_status
    ) values (
      v_registration_number,
      v_full_name,
      v_email,
      v_phone,
      v_gender,
      v_date_of_birth,
      v_school_name,
      v_education_level,
      case when v_education_level = 'OTHER' then v_education_level_other else null end,
      v_graduation_year,
      v_city,
      v_city_code,
      v_school_city,
      v_school_city_code,
      v_school_npsn,
      v_school_major,
      v_program.id,
      v_program.name,
      v_program.price,
      v_program.duration,
      v_target_university,
      v_target_study_program,
      v_target_study_program_2,
      v_selection_pathway,
      v_selection_year,
      v_referral_source,
      case when v_referral_source = 'OTHER' then v_referral_source_other else null end,
      v_motivation,
      v_additional_notes,
      'PENDING_PAYMENT',
      'UNPAID',
      'NOT_CREATED'
    )
    returning * into v_registration;
  exception when unique_violation then
    return jsonb_build_object(
      'ok', false,
      'code', 'EMAIL_EXISTS',
      'message', 'Email ini sudah terdaftar. Gunakan email lain atau cek status pendaftaranmu.'
    );
  end;

  v_order_id := 'ORDER-' || v_registration.registration_number;

  insert into public.payment_transactions (
    registration_id,
    payment_provider,
    order_id,
    amount,
    payment_status,
    expires_at
  ) values (
    v_registration.id,
    null,
    v_order_id,
    v_registration.program_price_snapshot,
    'UNPAID',
    now() + interval '3 days'
  );

  insert into public.enrollments (
    program_id,
    registration_id,
    enrollment_status
  ) values (
    v_program.id,
    v_registration.id,
    'PENDING'
  )
  on conflict (registration_id) do nothing;

  insert into public.admin_audit_logs (
    registration_id,
    actor_email,
    entity_type,
    entity_id,
    action,
    note
  ) values (
    v_registration.id,
    v_registration.email,
    'registration',
    v_registration.id::text,
    'SUBMITTED',
    'Pendaftaran dikirim melalui formulir publik'
  );

  return jsonb_build_object(
    'ok', true,
    'registration', to_jsonb(v_registration)
  );
end;
$$;

revoke all on function public.submit_registration(jsonb) from public;
grant execute on function public.submit_registration(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';

create or replace function public.get_registration_status(
  p_registration_number text,
  p_email text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_registration public.registrations%rowtype;
begin
  select * into v_registration
  from public.registrations r
  where upper(r.registration_number) = upper(trim(coalesce(p_registration_number, '')))
    and lower(r.email) = lower(trim(coalesce(p_email, '')))
  limit 1;

  if not found then
    return jsonb_build_object('found', false);
  end if;

  return jsonb_build_object(
    'found', true,
    'registration', jsonb_build_object(
      'registration_number', v_registration.registration_number,
      'full_name', v_registration.full_name,
      'email', v_registration.email,
      'program_name_snapshot', v_registration.program_name_snapshot,
      'program_price_snapshot', v_registration.program_price_snapshot,
      'program_duration_snapshot', v_registration.program_duration_snapshot,
      'target_university', v_registration.target_university,
      'target_study_program', v_registration.target_study_program,
      'target_study_program_2', v_registration.target_study_program_2,
      'registration_status', v_registration.registration_status,
      'payment_status', v_registration.payment_status,
      'account_status', v_registration.account_status,
      'submitted_at', v_registration.submitted_at
    )
  );
end;
$$;

revoke all on function public.get_registration_status(text, text) from public;
grant execute on function public.get_registration_status(text, text) to anon, authenticated;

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
    'target_study_program_2', v_registration.target_study_program_2,
    'registration_number', v_registration.registration_number
  );
end;
$$;

revoke all on function public.get_registration_onboarding(text) from public;
grant execute on function public.get_registration_onboarding(text) to authenticated;
