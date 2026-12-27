-- Perbaikan keamanan pertemanan & pesan. Jalankan setelah 0004_messages.sql.
-- Celah yang diperbaiki:
--   1) Pesan bisa dikirim tanpa berteman (policy lama hanya cek pengirim).
--   2) Pertemanan bisa dibuat langsung via insert ke tabel friends
--      tanpa persetujuan penerima (harusnya hanya lewat accept_friend_request).
--   3) Permintaan pertemanan bisa dipalsukan: addressee bisa memindahkan
--      requester_id ke orang lain lalu menerima sendiri, dan addressee
--      bisa menyetujui tanpa membuat baris teman.

-- ---------------------------------------------------------------------------
-- Helper: cek pertemanan sah = baris friends mutual DAN ada permintaan
-- berstatus accepted di antara keduanya. security definer supaya tidak
-- terhalang RLS tabel friends/friend_requests saat dipakai dari policy.
-- ---------------------------------------------------------------------------
create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.friends f
    where f.user_id = a and f.friend_id = b
      and exists (
        select 1 from public.friends r
        where r.user_id = b and r.friend_id = a
      )
  ) and exists (
    select 1 from public.friend_requests fr
    where fr.status = 'accepted'
      and (
        (fr.requester_id = a and fr.addressee_id = b)
        or (fr.requester_id = b and fr.addressee_id = a)
      )
  );
$$;

revoke all on function public.are_friends(uuid, uuid) from public, anon;
grant execute on function public.are_friends(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- friends: hanya accept_friend_request() (security definer) yang boleh
-- menulis/menghapus baris. Insert & delete langsung ditolak oleh RLS.
-- ---------------------------------------------------------------------------
drop policy if exists "friends_insert_own" on public.friends;
drop policy if exists "friends_delete_own" on public.friends;

-- Pertahankan grant-nya saja untuk baca; tulis/hapus hanya lewat RPC
-- security definer (owner tabel tetap punya privilege sendiri).
revoke insert, update, delete on public.friends from authenticated;

-- Bersihkan artefak serangan & data tidak konsisten:
--   - pertemanan diri sendiri
--   - baris sepihak (tanpa pasangan balik)
--   - pasangan dua arah yang tidak punya permintaan accepted
--     (hasil insert paksa; pertemanan asli selalu lahir dari accept_friend_request)
delete from public.friends f
where f.user_id = f.friend_id
   or not exists (
     select 1 from public.friends r
     where r.user_id = f.friend_id and r.friend_id = f.user_id
   )
   or not exists (
     select 1 from public.friend_requests fr
     where fr.status = 'accepted'
       and (
         (fr.requester_id = f.user_id and fr.addressee_id = f.friend_id)
         or (fr.requester_id = f.friend_id and fr.addressee_id = f.user_id)
       )
   );

-- ---------------------------------------------------------------------------
-- friend_requests: insert hanya status pending dan bukan ke diri sendiri;
-- addressee hanya boleh menolak (penerimaan wajib lewat accept_friend_request).
-- ---------------------------------------------------------------------------
drop policy if exists "friend_requests_insert_self" on public.friend_requests;
create policy "friend_requests_insert_self" on public.friend_requests
  for insert to authenticated
  with check (
    auth.uid() = requester_id
    and addressee_id <> auth.uid()
    and status = 'pending'
  );

drop policy if exists "friend_requests_update_addressee" on public.friend_requests;
create policy "friend_requests_update_addressee" on public.friend_requests
  for update to authenticated
  using (auth.uid() = addressee_id and status = 'pending')
  with check (auth.uid() = addressee_id and status = 'declined');

-- Pihak permintaan tidak boleh dipindahkan (mencegah pemalsuan penerimaan).
create or replace function public.lock_friend_request_parties()
returns trigger
language plpgsql
as $$
begin
  if new.id <> old.id
     or new.requester_id <> old.requester_id
     or new.addressee_id <> old.addressee_id then
    raise exception 'Pihak permintaan pertemanan tidak bisa diubah';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_friend_request_parties on public.friend_requests;
create trigger lock_friend_request_parties
before update on public.friend_requests
for each row execute function public.lock_friend_request_parties();

-- ---------------------------------------------------------------------------
-- messages: kirim pesan hanya antar teman sah; isi pesan tidak bisa diedit
-- (penerima hanya boleh menandai read_at); waktu pesan selalu waktu server.
-- ---------------------------------------------------------------------------
drop policy if exists "messages_insert_self" on public.messages;
create policy "messages_insert_between_friends" on public.messages
  for insert to authenticated
  with check (
    auth.uid() = sender_id
    and public.are_friends(auth.uid(), recipient_id)
  );

create or replace function public.lock_message_content()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.read_at := null;
    return new;
  end if;

  if new.id <> old.id
     or new.sender_id <> old.sender_id
     or new.recipient_id <> old.recipient_id
     or new.body <> old.body
     or new.created_at <> old.created_at then
    raise exception 'Isi pesan tidak bisa diubah';
  end if;
  return new;
end;
$$;

drop trigger if exists lock_message_content on public.messages;
create trigger lock_message_content
before insert or update on public.messages
for each row execute function public.lock_message_content();
