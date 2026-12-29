-- Midtrans Snap payment gateway support.
-- Jalankan setelah 0006_registrations.sql dan 0007_registration_school_details.sql.

-- ---------------------------------------------------------------------------
-- Public RPC: ambil data tagihan untuk membuat transaksi Snap.
-- Verifikasi nomor pendaftaran + email supaya tagihan orang lain tidak bisa diakses.
-- ---------------------------------------------------------------------------
create or replace function public.get_payment_checkout(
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
  v_transaction public.payment_transactions%rowtype;
begin
  select * into v_registration
  from public.registrations r
  where upper(r.registration_number) = upper(trim(coalesce(p_registration_number, '')))
    and lower(r.email) = lower(trim(coalesce(p_email, '')))
  limit 1;

  if not found then
    return jsonb_build_object('found', false);
  end if;

  select * into v_transaction
  from public.payment_transactions t
  where t.registration_id = v_registration.id
  order by t.created_at desc
  limit 1;

  return jsonb_build_object(
    'found', true,
    'registration', jsonb_build_object(
      'id', v_registration.id,
      'registration_number', v_registration.registration_number,
      'full_name', v_registration.full_name,
      'email', v_registration.email,
      'phone', v_registration.phone,
      'program_name_snapshot', v_registration.program_name_snapshot,
      'program_price_snapshot', v_registration.program_price_snapshot,
      'registration_status', v_registration.registration_status,
      'payment_status', v_registration.payment_status,
      'account_status', v_registration.account_status
    ),
    'transaction', case
      when v_transaction.id is null then null
      else jsonb_build_object(
        'id', v_transaction.id,
        'order_id', v_transaction.order_id,
        'amount', v_transaction.amount,
        'payment_status', v_transaction.payment_status,
        'expires_at', v_transaction.expires_at,
        'created_at', v_transaction.created_at
      )
    end
  );
end;
$$;

revoke all on function public.get_payment_checkout(text, text) from public;
grant execute on function public.get_payment_checkout(text, text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Service-role RPC: buat transaksi baru untuk percobaan bayar ulang.
-- ---------------------------------------------------------------------------
create or replace function public.create_payment_transaction(
  p_registration_id uuid,
  p_order_id text,
  p_amount integer,
  p_provider text,
  p_expires_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_registration public.registrations%rowtype;
  v_transaction public.payment_transactions%rowtype;
begin
  select * into v_registration
  from public.registrations r
  where r.id = p_registration_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Pendaftaran tidak ditemukan.');
  end if;

  if v_registration.payment_status = 'PAID' then
    return jsonb_build_object('ok', false, 'code', 'ALREADY_PAID', 'message', 'Pembayaran sudah lunas.');
  end if;

  if v_registration.registration_status not in ('PENDING_PAYMENT', 'EXPIRED') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Pendaftaran tidak dapat dibayar.');
  end if;

  insert into public.payment_transactions (
    registration_id,
    payment_provider,
    order_id,
    amount,
    payment_status,
    expires_at
  ) values (
    p_registration_id,
    p_provider,
    p_order_id,
    p_amount,
    'PENDING',
    coalesce(p_expires_at, now() + interval '1 day')
  )
  returning * into v_transaction;

  return jsonb_build_object('ok', true, 'transaction', to_jsonb(v_transaction));
end;
$$;

revoke all on function public.create_payment_transaction(uuid, text, integer, text, timestamptz) from public, anon, authenticated;
grant execute on function public.create_payment_transaction(uuid, text, integer, text, timestamptz) to service_role;

-- ---------------------------------------------------------------------------
-- Service-role RPC: terima notifikasi webhook Midtrans (setelah signature terverifikasi).
-- Idempoten: transaksi PAID tidak bisa diturunkan statusnya.
-- ---------------------------------------------------------------------------
create or replace function public.handle_payment_notification(
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id text := trim(coalesce(p_payload ->> 'order_id', ''));
  v_transaction_status text := lower(trim(coalesce(p_payload ->> 'transaction_status', '')));
  v_fraud_status text := lower(trim(coalesce(p_payload ->> 'fraud_status', 'accept')));
  v_payment_type text := nullif(trim(coalesce(p_payload ->> 'payment_type', '')), '');
  v_provider_transaction_id text := nullif(trim(coalesce(p_payload ->> 'transaction_id', '')), '');
  v_status_code text := trim(coalesce(p_payload ->> 'status_code', ''));
  v_settlement_time timestamptz;
  v_next_status text;
  v_transaction public.payment_transactions%rowtype;
begin
  if v_order_id = '' then
    return jsonb_build_object('ok', false, 'message', 'order_id wajib diisi.');
  end if;

  if v_transaction_status in ('settlement', 'capture') and v_fraud_status = 'accept' then
    v_next_status := 'PAID';
  elsif v_transaction_status = 'pending' then
    v_next_status := 'PENDING';
  elsif v_transaction_status in ('expire', 'expired') then
    v_next_status := 'EXPIRED';
  elsif v_transaction_status in ('cancel', 'deny', 'failed') or v_status_code like '4%' then
    v_next_status := 'FAILED';
  else
    return jsonb_build_object('ok', true, 'ignored', true, 'order_id', v_order_id);
  end if;

  select * into v_transaction
  from public.payment_transactions t
  where t.order_id = v_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Transaksi tidak ditemukan.');
  end if;

  if v_transaction.payment_status = 'PAID' then
    return jsonb_build_object('ok', true, 'order_id', v_order_id, 'payment_status', 'PAID', 'idempotent', true);
  end if;

  begin
    if coalesce(p_payload ->> 'settlement_time', '') <> '' then
      v_settlement_time := (p_payload ->> 'settlement_time')::timestamptz;
    end if;
  exception when others then
    v_settlement_time := now();
  end;

  update public.payment_transactions t
  set
    payment_provider = coalesce(v_provider_transaction_id, t.payment_provider, 'midtrans'),
    provider_transaction_id = coalesce(v_provider_transaction_id, t.provider_transaction_id),
    payment_method = coalesce(v_payment_type, t.payment_method),
    payment_status = v_next_status,
    paid_at = case when v_next_status = 'PAID' then coalesce(v_settlement_time, now()) else t.paid_at end,
    failure_reason = case
      when v_next_status = 'FAILED' then coalesce(p_payload ->> 'status_message', t.failure_reason)
      else t.failure_reason
    end
  where t.id = v_transaction.id
  returning * into v_transaction;

  if v_next_status = 'PAID' then
    update public.registrations r
    set
      registration_status = 'COMPLETED',
      account_status = 'ACTIVE',
      account_created_at = coalesce(r.account_created_at, now()),
      account_activated_at = now()
    where r.id = v_transaction.registration_id;

    update public.enrollments e
    set enrollment_status = 'ACTIVE', enrolled_at = coalesce(e.enrolled_at, now())
    where e.registration_id = v_transaction.registration_id
      and e.enrollment_status <> 'COMPLETED';
  end if;

  insert into public.admin_audit_logs (
    registration_id,
    actor_email,
    entity_type,
    entity_id,
    action,
    note,
    metadata
  ) values (
    v_transaction.registration_id,
    'midtrans:webhook',
    'payment_transaction',
    v_transaction.id::text,
    'PAYMENT_' || v_next_status,
    'Notifikasi pembayaran Midtrans: ' || v_order_id,
    jsonb_build_object('order_id', v_order_id, 'payment_status', v_next_status, 'payment_type', v_payment_type)
  );

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order_id,
    'payment_status', v_next_status
  );
end;
$$;

revoke all on function public.handle_payment_notification(jsonb) from public, anon, authenticated;
grant execute on function public.handle_payment_notification(jsonb) to service_role;

notify pgrst, 'reload schema';
