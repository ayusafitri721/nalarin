export const DEFAULT_AVATAR = '/assets/evenlyns/avatar-default.svg'

const LEGACY_DEFAULT_AVATARS = new Set(['#4E85FD', '#7563E8'])

export function normalizeAvatar(avatar?: string | null): string {
  const value = avatar?.trim()
  if (!value || LEGACY_DEFAULT_AVATARS.has(value.toUpperCase())) return DEFAULT_AVATAR
  return value
}

export function isAvatarImage(value?: string | null): boolean {
  return Boolean(value && (value.startsWith('data:image/') || value.startsWith('/') || /^https?:\/\//i.test(value)))
}

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_INPUT_BYTES = 5 * 1024 * 1024
const OUTPUT_SIZE = 256

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('Gambar gagal dibaca.'))
    reader.readAsDataURL(file)
  })
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Gambar tidak valid.'))
    image.src = source
  })
}

export async function fileToAvatarDataUrl(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Format gambar harus PNG, JPG, atau WebP.')
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Ukuran gambar maksimal 5 MB.')
  }

  const source = await readAsDataUrl(file)
  if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(source)) {
    throw new Error('Berkas ini bukan gambar yang didukung.')
  }

  const image = await loadImage(source)
  const side = Math.min(image.naturalWidth, image.naturalHeight)
  if (!side) throw new Error('Gambar tidak memiliki ukuran yang valid.')

  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Browser tidak mendukung pengolahan gambar.')

  context.drawImage(
    image,
    (image.naturalWidth - side) / 2,
    (image.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  )

  const output = canvas.toDataURL('image/jpeg', 0.82)
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(output)) {
    throw new Error('Gagal membuat data avatar.')
  }
  return output
}
