import { useEffect, useRef } from 'react'
import { supabase } from './supabase'

type ChangePayload = { new: Record<string, unknown>; old: Record<string, unknown> }

function involvesMe(payload: ChangePayload, meId: string, columns: string[]): boolean {
  return columns.some((column) => payload.new?.[column] === meId || payload.old?.[column] === meId)
}

export function useRealtimeRefresh(meId: string | null, onChange: () => void) {
  const instance = useRef(Math.random().toString(36).slice(2, 8))
  useEffect(() => {
    if (!supabase || !meId) return
    const channel = supabase
      .channel(`evenlyns-refresh-${meId}-${instance.current}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests' }, (payload) => {
        if (involvesMe(payload as unknown as ChangePayload, meId, ['requester_id', 'addressee_id'])) onChange()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, (payload) => {
        if (involvesMe(payload as unknown as ChangePayload, meId, ['user_id', 'friend_id'])) onChange()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        if (involvesMe(payload as unknown as ChangePayload, meId, ['sender_id', 'recipient_id'])) onChange()
      })
      .subscribe()

    const fallback = window.setInterval(() => onChange(), 12000)

    return () => {
      window.clearInterval(fallback)
      if (supabase) void supabase.removeChannel(channel)
    }
  }, [meId, onChange])
}
