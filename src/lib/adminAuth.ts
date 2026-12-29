const configured: string = import.meta.env.VITE_ADMIN_EMAILS ?? ''

export const adminEmails = configured
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean)

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false
  return adminEmails.includes(email.toLowerCase())
}
