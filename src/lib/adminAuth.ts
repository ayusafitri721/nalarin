// Daftar email admin dibaca dari environment variable, bukan hardcode di kode.
// Isi lewat .env.local (lokal) dan Vercel Environment Variables (produksi),
// dipisah koma, contoh: VITE_ADMIN_EMAILS=admin@domain.com,ops@domain.com
// Keamanan sebenarnya tetap di tabel public.admin_emails + RLS di Supabase;
// daftar di sini hanya untuk gating UX di frontend.
const configured: string = import.meta.env.VITE_ADMIN_EMAILS ?? ''

export const adminEmails: string[] = configured
  .split(',')
  .map((email: string) => email.trim().toLowerCase())
  .filter(Boolean)

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false
  return adminEmails.includes(email.toLowerCase())
}
