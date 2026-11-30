-- Fitur pertemanan antar user. Jalankan setelah 0001_initial.sql dan 0002_admin_users.sql.

create table if not exists public.admin_emails (
  email text primary key
);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (requester_id, addressee_id)
);

create table if not exists public.friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id)
);

create index if not exists friend_requests_addressee_idx on public.friend_requests(addressee_id);
create index if not exists friend_requests_requester_idx on public.friend_requests(requester_id);
create index if not exists friends_friend_id_idx on public.friends(friend_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.friend_requests to authenticated;
grant select, insert, delete on public.friends to authenticated;

alter table public.friend_requests enable row level security;
alter table public.friends enable row level security;

drop policy if exists "friend_requests_select_related" on public.friend_requests;
create policy "friend_requests_select_related" on public.friend_requests
  for select to authenticated using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "friend_requests_insert_self" on public.friend_requests;
create policy "friend_requests_insert_self" on public.friend_requests
  for insert to authenticated with check (auth.uid() = requester_id);

drop policy if exists "friend_requests_update_addressee" on public.friend_requests;
create policy "friend_requests_update_addressee" on public.friend_requests
  for update to authenticated using (auth.uid() = addressee_id) with check (auth.uid() = addressee_id);

drop policy if exists "friend_requests_update_requester" on public.friend_requests;
create policy "friend_requests_update_requester" on public.friend_requests
  for update to authenticated using (auth.uid() = requester_id and status = 'declined') with check (auth.uid() = requester_id and status = 'pending');

drop policy if exists "friend_requests_delete_requester" on public.friend_requests;
create policy "friend_requests_delete_requester" on public.friend_requests
  for delete to authenticated using (auth.uid() = requester_id and status = 'pending');

drop policy if exists "friends_select_own" on public.friends;
create policy "friends_select_own" on public.friends
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "friends_insert_own" on public.friends;
create policy "friends_insert_own" on public.friends
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "friends_delete_own" on public.friends;
create policy "friends_delete_own" on public.friends
  for delete to authenticated using (auth.uid() = user_id);

create or replace function public.list_friend_candidates()
returns table (
  id uuid,
  username text,
  full_name text,
  avatar text,
  level integer,
  xp integer,
  streak integer,
  last_sign_in_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus masuk untuk melihat daftar pengguna';
  end if;

  return query
    select
      p.id,
      p.username,
      p.full_name,
      p.avatar,
      p.level,
      p.xp,
      p.streak,
      u.last_sign_in_at
    from public.profiles p
    left join auth.users u on u.id = p.id
    where p.id <> auth.uid()
      and not exists (select 1 from public.admin_emails ae where lower(ae.email) = lower(p.email))
    order by p.full_name asc;
end;
$$;

create or replace function public.accept_friend_request(request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen public.friend_requests%rowtype;
begin
  select * into chosen
  from public.friend_requests
  where id = request_id and addressee_id = auth.uid() and status = 'pending';

  if not found then
    raise exception 'Permintaan tidak ditemukan';
  end if;

  update public.friend_requests
  set status = 'accepted', updated_at = now()
  where id = request_id;

  insert into public.friends (user_id, friend_id)
  values (chosen.requester_id, chosen.addressee_id), (chosen.addressee_id, chosen.requester_id)
  on conflict do nothing;
end;
$$;

create or replace function public.remove_friendship(target_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.friends
  where (user_id = auth.uid() and friend_id = target_id)
     or (user_id = target_id and friend_id = auth.uid());
end;
$$;

revoke all on function public.list_friend_candidates() from public, anon;
revoke all on function public.accept_friend_request(uuid) from public, anon;
revoke all on function public.remove_friendship(uuid) from public, anon;
grant execute on function public.list_friend_candidates() to authenticated;
grant execute on function public.accept_friend_request(uuid) to authenticated;
grant execute on function public.remove_friendship(uuid) to authenticated;
