import { sendJson } from '../lib/cache.js'
import { readBody } from '../lib/http.js'
import { callServiceRpc } from '../lib/supabaseServer.js'
import { createSnapTransaction, midtransConfig } from '../lib/midtrans.js'

function splitName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: 'Siswa', lastName: 'Evenlyns' }
  if (parts.length === 1) return { firstName: parts[0], lastName: 'Evenlyns' }
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') }
}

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

  let body
  try {
    body = await readBody(req)
  } catch (error) {
    return sendJson(res, 400, { error: error.message })
  }

  const registrationNumber = String(body.registrationNumber ?? '').trim()
  const email = String(body.email ?? '').trim().toLowerCase()
  if (!registrationNumber || !email) {
    return sendJson(res, 400, { error: 'Nomor pendaftaran dan email wajib diisi.' })
  }

  try {
    const checkout = await callServiceRpc('get_payment_checkout', {
      p_registration_number: registrationNumber,
      p_email: email,
    })
    if (!checkout?.found) {
      return sendJson(res, 404, { error: 'Pendaftaran tidak ditemukan. Pastikan nomor pendaftaran dan email cocok.' })
    }

    const registration = checkout.registration
    if (registration.payment_status === 'PAID') {
      return sendJson(res, 200, { alreadyPaid: true, paymentStatus: 'PAID', orderId: checkout.transaction?.order_id ?? null })
    }
    if (!['PENDING_PAYMENT', 'EXPIRED'].includes(registration.registration_status)) {
      return sendJson(res, 400, { error: 'Pendaftaran ini tidak dapat dibayar.' })
    }

    const amount = Number(registration.program_price_snapshot)
    if (!Number.isInteger(amount) || amount < 0) {
      return sendJson(res, 400, { error: 'Nominal tagihan tidak valid.' })
    }

    const suffix = Date.now().toString(36).toUpperCase()
    const orderId = `ORDER-${registration.registration_number}-${suffix}`.slice(0, 50)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    const created = await callServiceRpc('create_payment_transaction', {
      p_registration_id: registration.id,
      p_order_id: orderId,
      p_amount: amount,
      p_provider: 'midtrans',
      p_expires_at: expiresAt,
    })
    if (!created?.ok) {
      return sendJson(res, 400, { error: created?.message || 'Gagal menyiapkan transaksi.' })
    }

    const { firstName, lastName } = splitName(registration.full_name)
    const snap = await createSnapTransaction({
      orderId,
      amount,
      itemName: registration.program_name_snapshot || 'Program Evenlyns',
      customer: {
        first_name: firstName,
        last_name: lastName,
        email: registration.email,
        phone: registration.phone,
      },
    })

    return sendJson(res, 200, {
      snapToken: snap.token,
      clientKey: config.clientKey,
      snapScriptUrl: config.snapScriptUrl,
      orderId,
      amount,
      isProduction: config.isProduction,
      registrationNumber: registration.registration_number,
    })
  } catch (error) {
    return sendJson(res, 502, { error: error.message || 'Layanan pembayaran sedang tidak tersedia.' })
  }
}
