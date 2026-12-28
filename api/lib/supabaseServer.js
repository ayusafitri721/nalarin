export function supabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '')
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur.')
  }
  return { url, serviceKey }
}

export async function createAuthUser(email, password, metadata = {}) {
  const { url, serviceKey } = supabaseServerConfig()
  const response = await fetch(`${url}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: metadata }),
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch {}
  if (!response.ok && response.status !== 422) {
    throw new Error(data?.msg || data?.message || `Gagal membuat akun (${response.status}).`)
  }
  return data
}

export async function getRegistrationByOrderId(orderId) {
  const { url, serviceKey } = supabaseServerConfig()
  const response = await fetch(`${url}/rest/v1/payment_transactions?order_id=eq.${encodeURIComponent(orderId)}&select=registration_id,registrations(id,email,full_name)`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch {}
  if (!response.ok || !Array.isArray(data) || data.length === 0) return null
  const row = data[0]
  const reg = Array.isArray(row.registrations) ? row.registrations[0] : row.registrations
  return reg || null
}

export async function patchRegistration(registrationId, payload) {
  const { url, serviceKey } = supabaseServerConfig()
  const response = await fetch(`${url}/rest/v1/registrations?id=eq.${registrationId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch {}
  if (!response.ok) throw new Error(data?.message || `Gagal update registrasi (${response.status}).`)
  return data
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
