import { useEffect, useState } from 'react'
import type { LearningTrack } from '@/types'

export type ActiveTrack = 'semua' | LearningTrack

const KEY = 'evenlyns:active-track'
const tracks: ActiveTrack[] = ['semua', 'tk', 'sd', 'smp', 'sma', 'snbt', 'skd', 'tka', 'teknologi']
const EVENT = 'evenlyns:track-change'

export function readActiveTrack(): ActiveTrack {
  try {
    const value = localStorage.getItem(KEY)
    return tracks.includes(value as ActiveTrack) ? (value as ActiveTrack) : 'semua'
  } catch {
    return 'semua'
  }
}

export function writeActiveTrack(track: ActiveTrack) {
  try { localStorage.setItem(KEY, track) } catch { /* storage opsional */ }

  const url = new URL(window.location.href)
  if (track === 'semua') url.searchParams.delete('track')
  else url.searchParams.set('track', track)
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.dispatchEvent(new CustomEvent<ActiveTrack>(EVENT, { detail: track }))
}

export function useActiveTrack(): [ActiveTrack, (track: ActiveTrack) => void] {
  const [track, setTrack] = useState<ActiveTrack>(readActiveTrack)

  useEffect(() => {
    const handler = (event: Event) => setTrack((event as CustomEvent<ActiveTrack>).detail)
    window.addEventListener(EVENT, handler)
    return () => window.removeEventListener(EVENT, handler)
  }, [])

  return [track, writeActiveTrack]
}
