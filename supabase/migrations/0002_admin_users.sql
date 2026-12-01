-- Akses admin ke data pengguna. Jalankan setelah 0001_initial.sql.
-- Email admin harus sama dengan VITE_ADMIN_EMAILS di frontend.

create table if not exists public.admin_emails (
  email text primary key
);

alter table public.admin_emails enable row level security;

-- Daftar email admin. Jangan menaruh email asli di file ini (repo publik) --
-- cukup tambahkan baris di bawah ini lewat SQL Editor Supabase kamu:
--
--   insert into public.admin_emails (email) values
--     ('admin@domain-kamu.com')
--   on conflict (email) do nothing;
--
-- Email yang sama harus terdaftar di VITE_ADMIN_EMAILS pada environment
-- variable aplikasi (Vercel untuk produksi, .env.local untuk lokal).

create or replace function public.admin_list_users()
returns table (
  id uuid,
  username text,
  full_name text,
  email text,
  avatar text,
  level integer,
  xp integer,
  streak integer,
  onboarding_done boolean,
  lessons_completed integer,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_email text;
begin
  select lower(u.email) into caller_email
  from auth.users u
  where u.id = auth.uid();

  if caller_email is null or not exists (
    select 1 from public.admin_emails ae where lower(ae.email) = caller_email
  ) then
    raise exception 'Akses admin ditolak';
  end if;

  return query
    select
      p.id,
      p.username,
      p.full_name,
      p.email,
      p.avatar,
      p.level,
      p.xp,
      p.streak,
      (p.onboarding is not null) as onboarding_done,
      coalesce(array_length(up.completed_lessons, 1), 0) as lessons_completed,
      p.created_at,
      u.last_sign_in_at
    from public.profiles p
    left join public.user_progress up on up.user_id = p.id
    left join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;
