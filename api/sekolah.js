import { cachedJson, queryOf, sendJson } from './lib/cache.js'

const ALLOWED_LEVELS = new Set(['SD', 'SMP', 'SMA', 'MA', 'SMK', 'MI', 'MTS', 'TK'])
const CACHE_MS = 5 * 60 * 1000

export default async function handler(req, res) {
  const query = queryOf(req)
  const nama = String(query.nama ?? '').trim()
  const kodeWilayah = String(query.kode_wilayah ?? '').trim()
  const bentukPendidikan = String(query.bentuk_pendidikan ?? '').trim().toUpperCase()
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 30)

  if (!nama) {
    return sendJson(res, 400, { error: 'Kata kunci nama sekolah tidak boleh kosong.' })
  }
  if (!/^\d{4}(\d{2})?$/.test(kodeWilayah)) {
    return sendJson(res, 400, { error: 'Kode wilayah tidak valid.' })
  }
  if (!ALLOWED_LEVELS.has(bentukPendidikan)) {
    return sendJson(res, 400, { error: 'Jenjang pendidikan tidak valid.' })
  }

  const url = new URL('https://sekolah.devapi.id/sekolah')
  url.searchParams.set('nama', nama)
  url.searchParams.set('kode_wilayah', kodeWilayah)
  url.searchParams.set('bentuk_pendidikan', bentukPendidikan)
  url.searchParams.set('limit', String(limit))

  try {
    const payload = await cachedJson(url.toString(), CACHE_MS)
    const rows = Array.isArray(payload?.data) ? payload.data : []
    const schools = rows.map((row) => ({
      npsn: String(row.npsn ?? '').trim(),
      nama: String(row.nama ?? '').trim(),
      status: String(row.statusSatuanPendidikan ?? '').trim(),
      kecamatan: String(row.alamat?.nama_kecamatan ?? '').trim(),
      kabupaten: String(row.alamat?.nama_kabupaten ?? '').trim(),
      provinsi: String(row.alamat?.nama_provinsi ?? '').trim(),
      kodeWilayah: String(row.alamat?.kode_wilayah ?? '').trim(),
    }))
    return sendJson(res, 200, { schools }, 300)
  } catch {
    return sendJson(res, 502, { error: 'Layanan pencarian sekolah sedang tidak tersedia.' })
  }
}
