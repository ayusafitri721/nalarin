import { sendJson } from '../lib/cache.js'
import { readBody } from '../lib/http.js'
import { callServiceRpc } from '../lib/supabaseServer.js'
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
    return sendJson(res, 200, { ok: true })
  } catch (error) {
    return sendJson(res, 502, { error: error.message || 'Gagal memproses notifikasi pembayaran.' })
  }
}
