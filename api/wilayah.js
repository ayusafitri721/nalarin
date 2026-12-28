import { cachedJson, queryOf, sendJson } from './lib/cache.js'

const PROVINCES_URL = 'https://wilayah.id/api/provinces.json'
const DAY_MS = 24 * 60 * 60 * 1000
let combined = null

async function loadAll() {
  if (combined && Date.now() - combined.at < DAY_MS) return combined.data

  const provincesResponse = await cachedJson(PROVINCES_URL, DAY_MS)
  const provinces = Array.isArray(provincesResponse?.data) ? provincesResponse.data : []
  if (provinces.length === 0) throw new Error('Empty provinces response')

  const regencies = []
  for (let i = 0; i < provinces.length; i += 8) {
    const slice = provinces.slice(i, i + 8)
    const results = await Promise.allSettled(
      slice.map((province) =>
        cachedJson(`https://wilayah.id/api/regencies/${encodeURIComponent(province.code)}.json`, DAY_MS),
      ),
    )
    results.forEach((result, index) => {
      if (result.status !== 'fulfilled') return
      const items = Array.isArray(result.value?.data) ? result.value.data : []
      const provinceCode = String(slice[index].code ?? '').trim()
      const provinceName = String(slice[index].name ?? '').trim()
      for (const item of items) {
        const code = String(item.code ?? '').trim()
        const name = String(item.name ?? '').trim()
        if (!code || !name) continue
        regencies.push({
          code,
          name,
          provinceCode,
          provinceName,
          label: `${name}, ${provinceName}`,
          schoolCode: code.replace('.', ''),
        })
      }
    })
  }

  if (regencies.length === 0) throw new Error('Empty regencies response')
  regencies.sort((a, b) => a.label.localeCompare(b.label, 'id'))

  combined = { at: Date.now(), data: { provinces, regencies } }
  return combined.data
}

export default async function handler(req, res) {
  try {
    const { province } = queryOf(req)
    const data = await loadAll()
    if (province) {
      if (!/^\d{2}$/.test(String(province))) {
        return sendJson(res, 400, { error: 'Kode provinsi tidak valid.' })
      }
      return sendJson(res, 200, {
        provinces: data.provinces,
        regencies: data.regencies.filter((item) => item.provinceCode === province),
      }, 3600)
    }
    return sendJson(res, 200, data, 3600)
  } catch {
    return sendJson(res, 502, { error: 'Gagal memuat data wilayah. Silakan coba lagi.' })
  }
}
