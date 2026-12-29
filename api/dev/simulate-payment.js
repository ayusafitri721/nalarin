import { sendJson } from '../lib/cache.js'
import { readBody } from '../lib/http.js'
import { callServiceRpc, createAuthUser, getRegistrationByOrderId } from '../lib/supabaseServer.js'

export default async function handler(req, res) {
  const isLocalDev = !process.env.VERCEL && process.env.NODE_ENV !== 'production'
  const isProduction = process.env.VERCEL_ENV === 'production'
  const token = process.env.DEV_PAYMENT_SIM_TOKEN || ''
  const enabled = !isProduction && (isLocalDev || process.env.ENABLE_DEV_PAYMENT_SIMULATION === 'true')
  if (!enabled || (token ? req.headers['x-dev-sim-token'] !== token : !isLocalDev)) {
    return sendJson(res, 404, { error: 'Endpoint tidak tersedia.' })
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Metode tidak diizinkan.' })
  }

  let body
  try {
    body = await readBody(req)
  } catch (error) {
    return sendJson(res, 400, { error: error.message })
  }

  const { order_id } = body
  if (!order_id) {
    return sendJson(res, 400, { error: 'order_id wajib diisi.' })
  }

  // Simulasi notifikasi settlement dari Midtrans.
  const payload = {
    order_id,
    transaction_status: 'settlement',
    fraud_status: 'accept',
    payment_type: 'qris',
    status_code: '200',
    gross_amount: '0',
    signature_key: 'demo',
    settlement_time: new Date().toISOString(),
  }

  const result = await callServiceRpc('handle_payment_notification', { p_payload: payload })
  if (!result?.ok) {
    return sendJson(res, 400, { error: result?.message || 'Notifikasi tidak dapat diproses.' })
  }

  if (result.payment_status === 'PAID') {
    const reg = await getRegistrationByOrderId(order_id)
    if (reg?.email) {
      try {
        const initialPassword = process.env.NEW_ACCOUNT_INITIAL_PASSWORD || 'Evenlyns123!'
        await createAuthUser(reg.email, initialPassword, { full_name: reg.full_name })
      } catch {
        // abaikan jika akun sudah ada
      }
    }
  }

  return sendJson(res, 200, { ok: true, ...result })
}
