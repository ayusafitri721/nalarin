const configured: string = import.meta.env.VITE_ADMIN_EMAILS ?? ''

const defaults = [
  'ayusafitri721@gmail.com',
  'ayusafitri2789@gmail.com',
]

export const adminEmails = configured
  ? configured.split(',').map((email: string) => email.trim().toLowerCase()).filter(Boolean)
  : defaults

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false
  return adminEmails.includes(email.toLowerCase())
}
