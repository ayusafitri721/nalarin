import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

type CheckProps = {
  size?: number | string
  weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill'
  className?: string
  style?: CSSProperties
  animate?: boolean
}

// Satu sapuan yang melengkung halus di siku dan ujungnya, tidak bersudut tajam.
const CHECK_PATH = 'M4.6 12.6 C6.1 14.2 7.7 15.9 9.2 17.5 C9.8 18.1 10.8 18.1 11.4 17.4 C13.9 14.4 16.6 10.6 19.4 6.4'

export function Check({
  size = 20,
  weight = 'bold',
  className,
  style,
  animate = false,
}: CheckProps) {
  const strokeWidth = weight === 'bold' || weight === 'fill' ? 3.2 : 2.6
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={style}
      className={cn('shrink-0', className)}
    >
      <path
        d={CHECK_PATH}
        pathLength={1}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animate ? 'check-draw' : undefined}
      />
    </svg>
  )
}

export function CheckCircle({
  size = 20,
  className,
  style,
  animate = false,
}: CheckProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={style}
      className={cn('shrink-0', className)}
    >
      <circle cx="12" cy="12" r="10.25" fill="currentColor" fillOpacity=".16" />
      <circle cx="12" cy="12" r="10.25" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" />
      <g transform="translate(4.8 5.1) scale(.6)">
        <path
          d={CHECK_PATH}
          pathLength={1}
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={animate ? 'check-draw' : undefined}
        />
      </g>
    </svg>
  )
}
