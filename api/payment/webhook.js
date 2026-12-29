import { sendJson } from '../lib/cache.js'
import { readBody } from '../lib/http.js'
import { callServiceRpc, createAuthUser, getRegistrationByOrderId } from '../lib/supabaseServer.js'
import { midtransConfig, verifyMidtransSignature } from '../lib/midtrans.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Metode tidak diizinkan.' })
  }

  let config
  try {
    config = midtransConfig()
  } catch (error) {
    return sendJson(res, 503, { error: error.message })
  }

  let payload
  try {
    payload = await readBody(req)
  } catch (error) {
    return sendJson(res, 400, { error: error.message })
  }

  const valid = verifyMidtransSignature({
    orderId: payload.order_id,
    statusCode: payload.status_code,
    grossAmount: payload.gross_amount,
    signatureKey: payload.signature_key,
    serverKey: config.serverKey,
  })
  if (!valid) {
    return sendJson(res, 403, { error: 'Signature tidak valid.' })
  }

  try {
    const result = await callServiceRpc('handle_payment_notification', { p_payload: payload })
    if (!result?.ok) {
      return sendJson(res, 400, { error: result?.message || 'Notifikasi tidak dapat diproses.' })
    }
    if (result.payment_status === 'PAID') {
      try {
        const reg = await getRegistrationByOrderId(payload.order_id)
        if (reg?.email) {
          try {
            const initialPassword = process.env.NEW_ACCOUNT_INITIAL_PASSWORD || 'Evenlyns123!'
            await createAuthUser(reg.email, initialPassword, { full_name: reg.full_name })
          } catch {
            // ignore if user already exists
          }
        }
      } catch (error) {
        console.error('Gagal membuat akun setelah pembayaran PAID:', error)
      }
    }
    return sendJson(res, 200, { ok: true })
  } catch (error) {
    return sendJson(res, 502, { error: error.message || 'Gagal memproses notifikasi pembayaran.' })
  }
}
