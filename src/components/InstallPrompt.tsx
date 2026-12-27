import { useEffect, useState } from 'react'
import { MonitorSmartphone, X } from 'lucide-react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Device = 'ios' | 'android' | 'desktop'

const DISMISSED_KEY = 'evenlyns:install-dismissed'

function detectDevice(): Device {
  const ua = navigator.userAgent
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (ios) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<InstallPromptEvent | null>(null)
  const [device] = useState<Device>(detectDevice)
  const [showSteps, setShowSteps] = useState(false)
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(DISMISSED_KEY) === '1' } catch { return false }
  })
  const [installed, setInstalled] = useState(() => {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
    } catch {
      return false
    }
  })

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setDeferred(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed || dismissed) return null

  const dismiss = () => {
    try { localStorage.setItem(DISMISSED_KEY, '1') } catch { /* storage opsional */ }
    setDismissed(true)
  }

  const install = async () => {
    if (!deferred) {
      setShowSteps(true)
      return
    }
    await deferred.prompt()
    const choice = await deferred.userChoice
    if (choice.outcome === 'accepted') {
      setInstalled(true)
      setDeferred(null)
    } else {
      dismiss()
    }
  }

  const steps = device === 'ios'
    ? ['Ketuk tombol Bagikan di browser.', 'Pilih Tambahkan ke Layar Utama.', 'Konfirmasi dengan tombol Tambahkan.']
    : device === 'android'
      ? ['Buka menu tiga titik di browser.', 'Pilih Pasang aplikasi.', 'Konfirmasi dengan tombol Pasang.']
      : ['Klik ikon pasang di bilah alamat.', 'Atau buka menu browser lalu pilih Pasang Evenlyns.']

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex justify-center px-3">
      <div className="modal-in card pointer-events-auto relative w-full max-w-sm !p-4 shadow-modal sm:max-w-md sm:!p-5">
        <button
          onClick={dismiss}
          className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-lg text-muted transition-colors hover:bg-accent-soft hover:text-ink"
          aria-label="Tutup notifikasi pemasangan"
        >
          <X size={15} />
        </button>
        <div className="flex items-start gap-3 pr-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent sm:h-12 sm:w-12 sm:rounded-2xl">
            <MonitorSmartphone size={21} className="sm:hidden" />
            <MonitorSmartphone size={24} className="hidden sm:block" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-extrabold sm:text-base">Pasang Evenlyns di perangkat ini</h2>
            {showSteps ? (
              <ol className="mt-2 space-y-1.5">
                {steps.map((step, index) => (
                  <li key={step} className="flex gap-2 text-xs leading-relaxed text-muted sm:text-sm">
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-accent-soft text-[10px] font-extrabold text-accent">{index + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                Setelah dipasang, Evenlyns dibuka langsung dari layar utama tanpa mengetik alamat.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={install} className="btn btn-primary !px-3 !py-1.5 !text-[11px] sm:!px-4 sm:!py-2 sm:!text-xs">
                Pasang sekarang
              </button>
              <button onClick={dismiss} className="btn btn-outline !px-3 !py-1.5 !text-[11px] sm:!px-4 sm:!py-2 sm:!text-xs">
                Nanti saja
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
