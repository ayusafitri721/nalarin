export type PaymentCheckout = {
  snapToken: string
  clientKey: string
  snapScriptUrl: string
  orderId: string
  amount: number
  isProduction: boolean
  registrationNumber: string
}

export type PaymentCheckoutResult =
  | { alreadyPaid: true; paymentStatus: string; orderId: string | null }
  | ({ alreadyPaid?: false } & PaymentCheckout)

type SnapCallbacks = {
  onSuccess?: (result: unknown) => void
  onPending?: (result: unknown) => void
  onError?: (result: unknown) => void
  onClose?: () => void
}

type SnapInstance = {
  pay: (token: string, callbacks: SnapCallbacks) => void
}

declare global {
  interface Window {
    snap?: SnapInstance
  }
}

let snapScriptPromise: Promise<void> | null = null
let snapScriptKey = ''

function loadSnapScript(src: string, clientKey: string): Promise<void> {
  if (window.snap && snapScriptKey === clientKey) return Promise.resolve()
  if (snapScriptPromise && snapScriptKey === clientKey) return snapScriptPromise
  document.querySelector('script[src*="snap/snap.js"]')?.remove()
  snapScriptKey = clientKey
  snapScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.setAttribute('data-client-key', clientKey)
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      snapScriptPromise = null
      reject(new Error('Gagal memuat Midtrans Snap.'))
    }
    document.head.appendChild(script)
  })
  return snapScriptPromise
}

export async function createPaymentCheckout(params: {
  registrationNumber: string
  email: string
}): Promise<PaymentCheckoutResult> {
  const response = await fetch('/api/payment/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  const data = await response.json() as PaymentCheckoutResult & { error?: string }
  if (!response.ok) throw new Error(data.error || 'Gagal menyiapkan pembayaran.')
  return data
}

export async function openMidtransSnap(checkout: PaymentCheckout, callbacks: SnapCallbacks = {}): Promise<void> {
  await loadSnapScript(checkout.snapScriptUrl, checkout.clientKey)
  if (!window.snap) throw new Error('Midtrans Snap belum siap. Coba lagi.')
  window.snap.pay(checkout.snapToken, callbacks)
}
