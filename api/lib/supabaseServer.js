export function supabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '')
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur.')
  }
  return { url, serviceKey }
}

export async function callServiceRpc(name, args = {}) {
  const { url, serviceKey } = supabaseServerConfig()
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    body: JSON.stringify(args),
  })
  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    throw new Error(`Respons Supabase tidak valid (${response.status}).`)
  }
  if (!response.ok) {
    throw new Error(data?.message || `Gagal memanggil ${name} (${response.status}).`)
  }
  return data
}
