export type WilayahOption = {
  code: string
  name: string
  provinceCode: string
  provinceName: string
  label: string
  schoolCode: string
}

export type SchoolOption = {
  npsn: string
  nama: string
  status: string
  kecamatan: string
  kabupaten: string
  provinsi: string
  kodeWilayah: string
}

type WilayahResponse = {
  provinces: Array<{ code: string; name: string }>
  regencies: WilayahOption[]
  error?: string
}

type SchoolResponse = {
  schools: SchoolOption[]
  error?: string
}

const DAY_MS = 24 * 60 * 60 * 1000
const SCHOOL_CACHE_MS = 5 * 60 * 1000

let wilayahCache: { at: number; items: WilayahOption[] } | null = null
let wilayahRequest: Promise<WilayahOption[]> | null = null
const schoolCache = new Map<string, { at: number; items: SchoolOption[] }>()

export async function fetchWilayah(): Promise<WilayahOption[]> {
  if (wilayahCache && Date.now() - wilayahCache.at < DAY_MS) return wilayahCache.items
  if (wilayahRequest) return wilayahRequest

  wilayahRequest = (async () => {
    const response = await fetch('/api/wilayah')
    const data = (await response.json()) as WilayahResponse
    if (!response.ok) throw new Error(data.error || 'Gagal memuat data wilayah.')
    const items = Array.isArray(data.regencies) ? data.regencies : []
    wilayahCache = { at: Date.now(), items }
    return items
  })()

  try {
    return await wilayahRequest
  } finally {
    wilayahRequest = null
  }
}

export async function searchSchools(params: {
  nama: string
  kodeWilayah?: string
  bentukPendidikan: string
  signal?: AbortSignal
}): Promise<SchoolOption[]> {
  const nama = params.nama.trim()
  if (!nama) return []

  const query = new URLSearchParams({
    nama,
    bentuk_pendidikan: params.bentukPendidikan,
    limit: '10',
  })
  if (params.kodeWilayah?.trim()) query.set('kode_wilayah', params.kodeWilayah.trim())
  const key = query.toString()
  const hit = schoolCache.get(key)
  if (hit && Date.now() - hit.at < SCHOOL_CACHE_MS) return hit.items

  const response = await fetch(`/api/sekolah?${key}`, { signal: params.signal })
  const data = (await response.json()) as SchoolResponse
  if (!response.ok) throw new Error(data.error || 'Gagal mencari sekolah.')
  const items = Array.isArray(data.schools) ? data.schools : []
  schoolCache.set(key, { at: Date.now(), items })
  return items
}
