import { createHash } from 'node:crypto'

export function midtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY || ''
  const clientKey = process.env.MIDTRANS_CLIENT_KEY || ''
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true'
  if (!serverKey || !clientKey) {
    throw new Error('MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY belum diatur.')
  }
  if (isProduction && serverKey.startsWith('SB-')) {
    throw new Error('MIDTRANS_IS_PRODUCTION=true tetapi MIDTRANS_SERVER_KEY masih kunci Sandbox (awalan SB-). Gunakan kunci Production.')
  }
  if (!isProduction && !serverKey.startsWith('SB-')) {
    throw new Error('MIDTRANS_IS_PRODUCTION=false tetapi MIDTRANS_SERVER_KEY bukan kunci Sandbox. Pastikan menggunakan kunci Sandbox untuk development.')
  }
  return {
    serverKey,
    clientKey,
    isProduction,
    snapApiUrl: isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions',
    snapScriptUrl: isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js',
  }
}

export function verifyMidtransSignature({ orderId, statusCode, grossAmount, signatureKey, serverKey }) {
  if (!orderId || !statusCode || !grossAmount || !signatureKey || !serverKey) return false
  const expected = createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex')
  const a = Buffer.from(expected, 'hex')
  const b = Buffer.from(String(signatureKey), 'hex')
  return a.length === b.length && createHash('sha256').update(a).digest('hex') === createHash('sha256').update(b).digest('hex')
}

export async function createSnapTransaction({ orderId, amount, customer, itemName }) {
  const { serverKey, isProduction } = midtransConfig()
  const response = await fetch(
    isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
      },
      body: JSON.stringify({
        transaction_details: { order_id: orderId, gross_amount: amount },
        customer_details: customer,
        item_details: [{ id: orderId, price: amount, quantity: 1, name: itemName }],
        enabled_payments: ['qris', 'gopay', 'shopeepay', 'bca_va', 'bni_va', 'bri_va', 'mandiri_va', 'permata_va', 'other_va'],
      }),
    },
  )
  const text = await response.text()
  let payload = null
  try {
    payload = text ? JSON.parse(text) : null
  } catch {
    throw new Error(`Respons Midtrans tidak valid (${response.status}).`)
  }
  if (!response.ok || !payload?.token) {
    throw new Error(payload?.error_messages?.join(', ') || `Gagal membuat transaksi Midtrans (${response.status}).`)
  }
  return payload
}
