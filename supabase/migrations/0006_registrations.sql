-- Student Registration Feature + Admin Registration Management.
-- Jalankan setelah 0002_admin_users.sql (dan migrasi lain yang sudah ada).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- programs: daftar program belajar yang bisa dikelola admin.
-- Harga & nama program disimpan sebagai snapshot di registrations.
-- ---------------------------------------------------------------------------
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price integer not null default 0 check (price >= 0),
  duration text not null default '',
  benefits text[] not null default '{}',
  quota integer not null default 0 check (quota >= 0),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- registrations: data pendaftaran siswa baru.
-- Status pendaftaran, pembayaran, dan akun dipisahkan.
-- ---------------------------------------------------------------------------
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  registration_number text not null unique,
  full_name text not null,
  email text not null,
  phone text not null,
  gender text,
  date_of_birth date,
  school_name text not null,
  education_level text not null,
  education_level_other text,
  graduation_year integer not null,
  city text not null,
  school_major text,
  program_id uuid not null references public.programs(id) on delete restrict,
  program_name_snapshot text not null,
  program_price_snapshot integer not null check (program_price_snapshot >= 0),
  program_duration_snapshot text not null default '',
  target_university text not null,
  target_study_program text not null,
  selection_pathway text not null,
  selection_year integer not null,
  referral_source text,
  referral_source_other text,
  motivation text,
  additional_notes text,
  registration_status text not null default 'PENDING_PAYMENT'
    check (registration_status in ('PENDING_PAYMENT', 'COMPLETED', 'CANCELLED', 'EXPIRED')),
  payment_status text not null default 'UNPAID'
    check (payment_status in ('UNPAID', 'PENDING', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED')),
  account_status text not null default 'NOT_CREATED'
    check (account_status in ('NOT_CREATED', 'INVITED', 'ACTIVE', 'SUSPENDED')),
  account_created_at timestamptz,
  account_activated_at timestamptz,
  cancellation_reason text,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists registrations_active_email_unique
  on public.registrations (lower(email))
  where registration_status in ('PENDING_PAYMENT', 'COMPLETED');

create index if not exists registrations_program_id_idx on public.registrations(program_id);
create index if not exists registrations_status_idx on public.registrations(registration_status);
create index if not exists registrations_payment_status_idx on public.registrations(payment_status);
create index if not exists registrations_created_at_idx on public.registrations(created_at desc);
create index if not exists registrations_email_idx on public.registrations(lower(email));

-- ---------------------------------------------------------------------------
-- payment_transactions: tagihan/transaksi pembayaran (siap untuk Midtrans/Xendit).
-- Admin tidak boleh mengubah payment_status menjadi PAID secara manual.
-- ---------------------------------------------------------------------------
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  payment_provider text,
  provider_transaction_id text,
  order_id text not null unique,
  amount integer not null check (amount >= 0),
  payment_method text,
  payment_status text not null default 'UNPAID'
    check (payment_status in ('UNPAID', 'PENDING', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED')),
  paid_at timestamptz,
  expires_at timestamptz,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_transactions_registration_idx on public.payment_transactions(registration_id);

-- ---------------------------------------------------------------------------
-- enrollments: relasi siswa dan program setelah pendaftaran/aktivasi.
-- ---------------------------------------------------------------------------
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.profiles(id) on delete set null,
  program_id uuid not null references public.programs(id) on delete restrict,
  registration_id uuid not null unique references public.registrations(id) on delete cascade,
  enrollment_status text not null default 'PENDING'
    check (enrollment_status in ('PENDING', 'ACTIVE', 'INACTIVE', 'COMPLETED')),
  enrolled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- admin_audit_logs: catatan aksi penting admin (dan submit publik).
-- ---------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid references public.registrations(id) on delete cascade,
  actor_email text not null default 'system',
  entity_type text not null default 'registration',
  entity_id text,
  action text not null,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_registration_idx on public.admin_audit_logs(registration_id, created_at desc);

-- ---------------------------------------------------------------------------
-- registration_counters: nomor pendaftaran unik per tahun seleksi.
-- ---------------------------------------------------------------------------
create table if not exists public.registration_counters (
  year integer primary key,
  last_number bigint not null default 0
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists programs_touch_updated_at on public.programs;
create trigger programs_touch_updated_at
before update on public.programs
for each row execute function public.touch_updated_at();

drop trigger if exists registrations_touch_updated_at on public.registrations;
create trigger registrations_touch_updated_at
before update on public.registrations
for each row execute function public.touch_updated_at();

drop trigger if exists payment_transactions_touch_updated_at on public.payment_transactions;
create trigger payment_transactions_touch_updated_at
before update on public.payment_transactions
for each row execute function public.touch_updated_at();

drop trigger if exists enrollments_touch_updated_at on public.enrollments;
create trigger enrollments_touch_updated_at
before update on public.enrollments
for each row execute function public.touch_updated_at();

-- Sinkronkan payment_status ringkas di registrations saat transaksi berubah.
create or replace function public.sync_registration_payment_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.registrations
  set payment_status = new.payment_status, updated_at = now()
  where id = new.registration_id;
  return new;
end;
$$;

drop trigger if exists payment_transactions_sync_status on public.payment_transactions;
create trigger payment_transactions_sync_status
after insert or update of payment_status on public.payment_transactions
for each row execute function public.sync_registration_payment_status();

-- ---------------------------------------------------------------------------
-- RLS: semua akses lewat RPC security definer, bukan akses tabel langsung.
-- ---------------------------------------------------------------------------
alter table public.programs enable row level security;
alter table public.registrations enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.enrollments enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.registration_counters enable row level security;

revoke all on table public.programs from anon, authenticated;
revoke all on table public.registrations from anon, authenticated;
revoke all on table public.payment_transactions from anon, authenticated;
revoke all on table public.enrollments from anon, authenticated;
revoke all on table public.admin_audit_logs from anon, authenticated;
revoke all on table public.registration_counters from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helper admin
-- ---------------------------------------------------------------------------
create or replace function public.is_evenlyns_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from auth.users u
    join public.admin_emails ae on lower(ae.email) = lower(u.email)
    where u.id = auth.uid()
  );
$$;

create or replace function public.current_actor_email()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((select lower(email) from auth.users where id = auth.uid()), 'system');
$$;

revoke all on function public.is_evenlyns_admin() from public, anon;
revoke all on function public.current_actor_email() from public, anon;
revoke all on function public.sync_registration_payment_status() from public, anon, authenticated;
grant execute on function public.is_evenlyns_admin() to authenticated;
grant execute on function public.current_actor_email() to authenticated;

-- ---------------------------------------------------------------------------
-- Public RPC: daftar program aktif + sisa kuota
-- ---------------------------------------------------------------------------
create or replace function public.get_public_programs()
returns table (
  id uuid,
  slug text,
  name text,
  description text,
  price integer,
  duration text,
  benefits text[],
  quota integer,
  status text,
  registered_count bigint,
  quota_remaining integer,
  is_available boolean
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    p.id,
    p.slug,
    p.name,
    p.description,
    p.price,
    p.duration,
    p.benefits,
    p.quota,
    p.status,
    count(r.id) filter (
      where r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
    ) as registered_count,
    greatest(
      p.quota - count(r.id) filter (
        where r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
      ),
      0
    )::integer as quota_remaining,
    (
      p.quota > 0
      and count(r.id) filter (
        where r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
      ) < p.quota
    ) as is_available
  from public.programs p
  left join public.registrations r on r.program_id = p.id
  where p.status = 'ACTIVE'
  group by p.id
  order by p.created_at asc;
$$;

revoke all on function public.get_public_programs() from public;
grant execute on function public.get_public_programs() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Public RPC: kirim pendaftaran
-- ---------------------------------------------------------------------------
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
  v_city text := trim(coalesce(p_payload ->> 'city', ''));
  v_school_major text := nullif(trim(coalesce(p_payload ->> 'school_major', '')), '');
  v_program_id uuid;
  v_program public.programs%rowtype;
  v_target_university text := trim(coalesce(p_payload ->> 'target_university', ''));
  v_target_study_program text := trim(coalesce(p_payload ->> 'target_study_program', ''));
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

  if v_city = '' or length(v_city) < 2 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Kota domisili wajib diisi.');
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

  -- Serialisasi pendaftaran dengan email yang sama.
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

  -- Kunci baris program untuk pengecekan kuota yang aman terhadap pendaftaran bersamaan.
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
      school_major,
      program_id,
      program_name_snapshot,
      program_price_snapshot,
      program_duration_snapshot,
      target_university,
      target_study_program,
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
      v_school_major,
      v_program.id,
      v_program.name,
      v_program.price,
      v_program.duration,
      v_target_university,
      v_target_study_program,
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

-- ---------------------------------------------------------------------------
-- Public RPC: cek status pendaftaran dengan nomor + email
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Admin RPC: daftar pendaftar
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_registrations()
returns setof public.registrations
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  return query
    select * from public.registrations r
    order by r.created_at desc;
end;
$$;

revoke all on function public.admin_list_registrations() from public, anon;
grant execute on function public.admin_list_registrations() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: detail pendaftaran + transaksi + riwayat aksi
-- ---------------------------------------------------------------------------
create or replace function public.admin_get_registration(p_registration_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_registration jsonb;
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  select to_jsonb(r) into v_registration
  from public.registrations r
  where r.id = p_registration_id;

  if v_registration is null then
    return jsonb_build_object('found', false);
  end if;

  return jsonb_build_object(
    'found', true,
    'registration', v_registration,
    'transactions', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.created_at desc)
      from public.payment_transactions t
      where t.registration_id = p_registration_id
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.created_at desc)
      from public.admin_audit_logs e
      where e.registration_id = p_registration_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_get_registration(uuid) from public, anon;
grant execute on function public.admin_get_registration(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: daftar semua program + jumlah pendaftar
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_programs()
returns table (
  id uuid,
  slug text,
  name text,
  description text,
  price integer,
  duration text,
  benefits text[],
  quota integer,
  status text,
  registered_count bigint,
  quota_remaining integer,
  is_available boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  return query
    select
      p.id,
      p.slug,
      p.name,
      p.description,
      p.price,
      p.duration,
      p.benefits,
      p.quota,
      p.status,
      count(r.id) filter (
        where r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
      ) as registered_count,
      greatest(
        p.quota - count(r.id) filter (
          where r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
        ),
        0
      )::integer as quota_remaining,
      (
        p.quota > 0
        and count(r.id) filter (
          where r.registration_status in ('PENDING_PAYMENT', 'COMPLETED')
        ) < p.quota
      ) as is_available,
      p.created_at,
      p.updated_at
    from public.programs p
    left join public.registrations r on r.program_id = p.id
    group by p.id
    order by p.created_at asc;
end;
$$;

revoke all on function public.admin_list_programs() from public, anon;
grant execute on function public.admin_list_programs() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: tambah/ubah program
-- ---------------------------------------------------------------------------
create or replace function public.admin_save_program(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_name text := trim(coalesce(p_payload ->> 'name', ''));
  v_slug text := nullif(trim(coalesce(p_payload ->> 'slug', '')), '');
  v_description text := trim(coalesce(p_payload ->> 'description', ''));
  v_price integer;
  v_duration text := trim(coalesce(p_payload ->> 'duration', ''));
  v_benefits text[];
  v_quota integer;
  v_status text := upper(trim(coalesce(p_payload ->> 'status', 'ACTIVE')));
  v_program public.programs%rowtype;
  v_suffix integer := 2;
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  if v_name = '' or length(v_name) < 2 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Nama program minimal 2 karakter.');
  end if;

  if coalesce(p_payload ->> 'price', '') !~ '^[0-9]+$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Harga program tidak valid.');
  end if;
  v_price := (p_payload ->> 'price')::integer;

  if v_duration = '' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Durasi program wajib diisi.');
  end if;

  if coalesce(p_payload ->> 'quota', '') !~ '^[0-9]+$' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Kuota program tidak valid.');
  end if;
  v_quota := (p_payload ->> 'quota')::integer;
  if v_quota < 1 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Kuota program minimal 1.');
  end if;

  if v_status not in ('ACTIVE', 'INACTIVE') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Status program tidak valid.');
  end if;

  select coalesce(array_agg(value), '{}'::text[])
  into v_benefits
  from jsonb_array_elements_text(coalesce(p_payload -> 'benefits', '[]'::jsonb)) as item(value);

  if nullif(trim(coalesce(p_payload ->> 'id', '')), '') is not null then
    begin
      v_id := (p_payload ->> 'id')::uuid;
    exception when others then
      return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Program tidak ditemukan.');
    end;
  end if;

  if v_id is null then
    if v_slug is null then
      v_slug := trim(both '-' from lower(regexp_replace(v_name, '[^a-zA-Z0-9]+', '-', 'g')));
      if v_slug = '' then
        v_slug := 'program';
      end if;
    end if;
    while exists (select 1 from public.programs p where p.slug = v_slug) loop
      v_slug := v_slug || '-' || v_suffix::text;
      v_suffix := v_suffix + 1;
    end loop;

    begin
      insert into public.programs (slug, name, description, price, duration, benefits, quota, status)
      values (v_slug, v_name, v_description, v_price, v_duration, v_benefits, v_quota, v_status)
      returning * into v_program;
    exception when unique_violation then
      return jsonb_build_object('ok', false, 'code', 'SLUG_EXISTS', 'message', 'Slug program sudah dipakai.');
    end;

    insert into public.admin_audit_logs (actor_email, entity_type, entity_id, action, note, metadata)
    values (
      public.current_actor_email(),
      'program',
      v_program.id::text,
      'CREATE_PROGRAM',
      'Program ' || v_program.name || ' ditambahkan',
      jsonb_build_object('program_id', v_program.id, 'name', v_program.name, 'price', v_program.price, 'quota', v_program.quota)
    );
  else
    begin
      update public.programs p
      set
        slug = coalesce(v_slug, p.slug),
        name = v_name,
        description = v_description,
        price = v_price,
        duration = v_duration,
        benefits = v_benefits,
        quota = v_quota,
        status = v_status
      where p.id = v_id
      returning * into v_program;
    exception when unique_violation then
      return jsonb_build_object('ok', false, 'code', 'SLUG_EXISTS', 'message', 'Slug program sudah dipakai.');
    end;

    if v_program.id is null then
      return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Program tidak ditemukan.');
    end if;

    insert into public.admin_audit_logs (actor_email, entity_type, entity_id, action, note, metadata)
    values (
      public.current_actor_email(),
      'program',
      v_program.id::text,
      'UPDATE_PROGRAM',
      'Program ' || v_program.name || ' diperbarui',
      jsonb_build_object('program_id', v_program.id, 'name', v_program.name, 'price', v_program.price, 'quota', v_program.quota, 'status', v_program.status)
    );
  end if;

  return jsonb_build_object('ok', true, 'program', to_jsonb(v_program));
end;
$$;

revoke all on function public.admin_save_program(jsonb) from public, anon;
grant execute on function public.admin_save_program(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: aktif/nonaktifkan program
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_program_status(
  p_program_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_program public.programs%rowtype;
  v_status text := upper(trim(coalesce(p_status, '')));
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  if v_status not in ('ACTIVE', 'INACTIVE') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Status program tidak valid.');
  end if;

  update public.programs p
  set status = v_status
  where p.id = p_program_id
  returning * into v_program;

  if v_program.id is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Program tidak ditemukan.');
  end if;

  insert into public.admin_audit_logs (actor_email, entity_type, entity_id, action, note, metadata)
  values (
    public.current_actor_email(),
    'program',
    v_program.id::text,
    case when v_status = 'ACTIVE' then 'ACTIVATE_PROGRAM' else 'DEACTIVATE_PROGRAM' end,
    'Program ' || v_program.name || ' diubah menjadi ' || v_status,
    jsonb_build_object('program_id', v_program.id, 'status', v_status)
  );

  return jsonb_build_object('ok', true, 'program', to_jsonb(v_program));
end;
$$;

revoke all on function public.admin_set_program_status(uuid, text) from public, anon;
grant execute on function public.admin_set_program_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: batalkan pendaftaran (dengan alasan)
-- ---------------------------------------------------------------------------
create or replace function public.admin_cancel_registration(
  p_registration_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_reason text := trim(coalesce(p_reason, ''));
  v_registration public.registrations%rowtype;
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  if v_reason = '' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Alasan pembatalan wajib diisi.');
  end if;

  select * into v_registration
  from public.registrations r
  where r.id = p_registration_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Pendaftaran tidak ditemukan.');
  end if;

  if v_registration.registration_status not in ('PENDING_PAYMENT', 'EXPIRED') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Hanya pendaftaran yang menunggu pembayaran atau kedaluwarsa yang dapat dibatalkan.');
  end if;

  update public.registrations r
  set registration_status = 'CANCELLED', cancellation_reason = v_reason
  where r.id = p_registration_id
  returning * into v_registration;

  insert into public.admin_audit_logs (registration_id, actor_email, entity_type, entity_id, action, note)
  values (
    p_registration_id,
    public.current_actor_email(),
    'registration',
    p_registration_id::text,
    'CANCEL_REGISTRATION',
    'Pendaftaran dibatalkan: ' || v_reason
  );

  return jsonb_build_object('ok', true, 'registration', to_jsonb(v_registration));
end;
$$;

revoke all on function public.admin_cancel_registration(uuid, text) from public, anon;
grant execute on function public.admin_cancel_registration(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: ubah status akun (INVITED / ACTIVE / SUSPENDED)
-- ---------------------------------------------------------------------------
create or replace function public.admin_update_account_status(
  p_registration_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text := upper(trim(coalesce(p_status, '')));
  v_registration public.registrations%rowtype;
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  if v_status not in ('INVITED', 'ACTIVE', 'SUSPENDED') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Status akun tidak dapat diubah ke status tersebut.');
  end if;

  update public.registrations r
  set
    account_status = v_status,
    account_created_at = case when v_status = 'ACTIVE' then coalesce(r.account_created_at, now()) else r.account_created_at end,
    account_activated_at = case when v_status = 'ACTIVE' then coalesce(r.account_activated_at, now()) else r.account_activated_at end
  where r.id = p_registration_id
  returning * into v_registration;

  if v_registration.id is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Pendaftaran tidak ditemukan.');
  end if;

  if v_status = 'ACTIVE' then
    update public.enrollments e
    set enrollment_status = 'ACTIVE', enrolled_at = coalesce(e.enrolled_at, now())
    where e.registration_id = p_registration_id
      and e.enrollment_status <> 'COMPLETED';
  elsif v_status = 'SUSPENDED' then
    update public.enrollments e
    set enrollment_status = 'INACTIVE'
    where e.registration_id = p_registration_id;
  end if;

  insert into public.admin_audit_logs (registration_id, actor_email, entity_type, entity_id, action, note)
  values (
    p_registration_id,
    public.current_actor_email(),
    'registration',
    p_registration_id::text,
    'ACCOUNT_STATUS_CHANGED',
    'Status akun diubah menjadi ' || v_status
  );

  return jsonb_build_object('ok', true, 'registration', to_jsonb(v_registration));
end;
$$;

revoke all on function public.admin_update_account_status(uuid, text) from public, anon;
grant execute on function public.admin_update_account_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: kirim ulang info pembayaran
-- ---------------------------------------------------------------------------
create or replace function public.admin_resend_payment_info(p_registration_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_registration public.registrations%rowtype;
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  select * into v_registration
  from public.registrations r
  where r.id = p_registration_id;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Pendaftaran tidak ditemukan.');
  end if;

  insert into public.admin_audit_logs (registration_id, actor_email, entity_type, entity_id, action, note)
  values (
    p_registration_id,
    public.current_actor_email(),
    'registration',
    p_registration_id::text,
    'RESEND_PAYMENT_INFO',
    'Admin mengirim ulang informasi pembayaran'
  );

  return jsonb_build_object('ok', true, 'registration', to_jsonb(v_registration));
end;
$$;

revoke all on function public.admin_resend_payment_info(uuid) from public, anon;
grant execute on function public.admin_resend_payment_info(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: kirim ulang email aktivasi
-- ---------------------------------------------------------------------------
create or replace function public.admin_resend_activation(p_registration_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_registration public.registrations%rowtype;
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  update public.registrations r
  set account_status = case when r.account_status = 'NOT_CREATED' then 'INVITED' else r.account_status end
  where r.id = p_registration_id
  returning * into v_registration;

  if v_registration.id is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Pendaftaran tidak ditemukan.');
  end if;

  insert into public.admin_audit_logs (registration_id, actor_email, entity_type, entity_id, action, note)
  values (
    p_registration_id,
    public.current_actor_email(),
    'registration',
    p_registration_id::text,
    'RESEND_ACTIVATION',
    'Admin mengirim ulang email aktivasi akun'
  );

  return jsonb_build_object('ok', true, 'registration', to_jsonb(v_registration));
end;
$$;

revoke all on function public.admin_resend_activation(uuid) from public, anon;
grant execute on function public.admin_resend_activation(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin RPC: catat aksi tindak lanjut (expired, gagal bayar, kendala aktivasi, dll)
-- ---------------------------------------------------------------------------
create or replace function public.admin_log_registration_action(
  p_registration_id uuid,
  p_action text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_action text := upper(trim(coalesce(p_action, '')));
  v_log public.admin_audit_logs%rowtype;
begin
  if not public.is_evenlyns_admin() then
    raise exception 'Akses admin ditolak';
  end if;

  if v_action = '' then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Aksi wajib diisi.');
  end if;

  if not exists (select 1 from public.registrations r where r.id = p_registration_id) then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Pendaftaran tidak ditemukan.');
  end if;

  insert into public.admin_audit_logs (registration_id, actor_email, entity_type, entity_id, action, note)
  values (
    p_registration_id,
    public.current_actor_email(),
    'registration',
    p_registration_id::text,
    v_action,
    nullif(trim(coalesce(p_note, '')), '')
  )
  returning * into v_log;

  return jsonb_build_object('ok', true, 'log', to_jsonb(v_log));
end;
$$;

revoke all on function public.admin_log_registration_action(uuid, text, text) from public, anon;
grant execute on function public.admin_log_registration_action(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Seed program bawaan sesuai penawaran landing page Evenlyns.
-- ---------------------------------------------------------------------------
insert into public.programs (slug, name, description, price, duration, benefits, quota, status)
values (
  'bimbel-seleksi-mandiri-bela-negara-upn',
  'Bimbel Seleksi Mandiri Bela Negara UPN',
  'Persiapan Seleksi Mandiri Bela Negara untuk UPNVJ Jakarta, UPNVY Yogyakarta, dan UPNVT Jawa Timur. Materi digital, latihan soal, try out mingguan, kelas Zoom, konsultasi jurusan dan IPI, serta pendampingan pendaftaran.',
  55000,
  'Sampai seleksi mandiri',
  array[
    '50+ materi digital',
    'Latihan soal berbasis website',
    'Try out mingguan',
    'Kelas Zoom 3 kali seminggu',
    'Konsultasi jurusan dan IPI',
    'Pendampingan pendaftaran'
  ],
  100,
  'ACTIVE'
)
on conflict (slug) do nothing;

notify pgrst, 'reload schema';
