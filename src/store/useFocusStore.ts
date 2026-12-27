import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useAppStore } from '@/store/useAppStore'

export type FocusMode = 'focus' | 'short' | 'long'

export interface FocusSession {
  id: string
  topic: string
  minutes: number
  completedAt: string
}

interface FocusState {
  owner: string
  background: 'senja' | 'malam' | 'taman' | 'hujan'
  topic: string
  mode: FocusMode
  durationSec: number
  remainingSec: number
  endsAt: number | null
  running: boolean
  sessions: number
  totalMinutes: number
  history: FocusSession[]
  bindOwner: (owner: string) => void
  setBackground: (background: FocusState['background']) => void
  setTopic: (topic: string) => void
  setDuration: (minutes: number) => void
  start: (mode: FocusMode, minutes: number) => void
  pause: () => void
  resume: () => void
  reset: () => void
  complete: (topic: string) => { mode: FocusMode; minutes: number }
}

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      owner: '',
      background: 'senja',
      topic: 'Belajar umum',
      bindOwner: (owner) => set({
        owner,
        topic: 'Belajar umum',
        mode: 'focus',
        durationSec: 25 * 60,
        remainingSec: 25 * 60,
        endsAt: null,
        running: false,
        sessions: 0,
        totalMinutes: 0,
        history: [],
      }),
      setBackground: (background) => set({ background }),
      setTopic: (topic) => set({ topic }),
      setDuration: (minutes) => {
        const durationSec = Math.max(1, Math.round(minutes)) * 60
        set({ mode: 'focus', durationSec, remainingSec: durationSec, endsAt: null, running: false })
      },
      mode: 'focus',
      durationSec: 25 * 60,
      remainingSec: 25 * 60,
      endsAt: null,
      running: false,
      sessions: 0,
      totalMinutes: 0,
      history: [],

      start: (mode, minutes) => {
        const durationSec = Math.max(1, Math.round(minutes)) * 60
        set({ mode, durationSec, remainingSec: durationSec, endsAt: Date.now() + durationSec * 1000, running: true })
      },
      pause: () => {
        const { endsAt } = get()
        if (!endsAt) return
        set({ remainingSec: Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)), endsAt: null, running: false })
      },
      resume: () => {
        const { remainingSec } = get()
        if (remainingSec <= 0) return
        set({ endsAt: Date.now() + remainingSec * 1000, running: true })
      },
      reset: () => {
        const { durationSec } = get()
        set({ remainingSec: durationSec, endsAt: null, running: false })
      },
      complete: (topic) => {
        const { mode, durationSec, sessions, totalMinutes, history } = get()
        const minutes = Math.round(durationSec / 60)
        const record: FocusSession = {
          id: `focus-${Date.now()}`,
          topic: topic.trim() || 'Belajar umum',
          minutes,
          completedAt: new Date().toISOString(),
        }
        set({
          running: false,
          endsAt: null,
          remainingSec: 0,
          ...(mode === 'focus'
            ? {
                sessions: sessions + 1,
                totalMinutes: totalMinutes + minutes,
                history: [record, ...history].slice(0, 8),
              }
            : {}),
        })
        return { mode, minutes }
      },
    }),
    { name: 'evenlyns-focus', version: 2 },
  ),
)

export function useFocusOwner() {
  const email = useAppStore((state) => state.user?.email ?? '')
  const owner = useFocusStore((state) => state.owner)
  const bindOwner = useFocusStore((state) => state.bindOwner)

  useEffect(() => {
    if (email && owner !== email) bindOwner(email)
  }, [email, owner, bindOwner])
}
