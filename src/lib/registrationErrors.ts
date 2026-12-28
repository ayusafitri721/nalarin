export class RegistrationError extends Error {
  code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'RegistrationError'
    this.code = code
  }
}

export function friendlyRegistrationError(error: unknown): string {
  if (error instanceof RegistrationError) return error.message
  return 'Terjadi kesalahan. Silakan coba lagi beberapa saat.'
}
