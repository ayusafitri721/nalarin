import { type ReactNode } from 'react'
import { Warning } from '@phosphor-icons/react'

export function SandboxBadge({ children }: { children?: ReactNode }) {
  const isSandbox = import.meta.env.VITE_MIDTRANS_IS_PRODUCTION !== 'true'
  if (!isSandbox) return null
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[10px] font-bold text-warning">
      <Warning size={12} />
      SANDBOX MODE
      {children}
    </span>
  )
}
