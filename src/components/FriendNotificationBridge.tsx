import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchFriendsState } from '@/lib/friends'
import { showBrowserNotification } from '@/lib/notifications'
import { readNotificationPrefs } from '@/lib/notificationPrefs'
import { useAppStore } from '@/store/useAppStore'

export function FriendNotificationBridge() {
  useEffect(() => {
    if (!supabase) return
    let channel: ReturnType<typeof supabase.channel> | null = null

    void supabase.auth.getUser().then(({ data }) => {
      const me = data.user?.id
      if (!me || !supabase) return
      channel = supabase
        .channel('friend-requests')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'friend_requests' },
          async (payload) => {
            const row = payload.new as { requester_id?: string; addressee_id?: string }
            if (row.addressee_id !== me || !row.requester_id) return
            const senderId = row.requester_id
            const state = await fetchFriendsState()
            const sender = state.status === 'ready' ? state.users.find((user) => user.id === senderId) : undefined
            const name = sender?.name ?? 'Seseorang'
            useAppStore.getState().showToast(`${name} ingin berteman. Cek halaman Friends.`, 'info')
            if (!readNotificationPrefs().social) return
            await showBrowserNotification({
              title: `${name} ingin berteman`,
              body: 'Buka Evenlyns untuk menerima atau menolak.',
              href: '/app/friends',
              tag: `friend-${senderId}`,
            })
          },
        )
        .subscribe()
    })

    return () => { if (channel && supabase) void supabase.removeChannel(channel) }
  }, [])

  useEffect(() => {
    if (!supabase) return
    let channel: ReturnType<typeof supabase.channel> | null = null

    void supabase.auth.getUser().then(({ data }) => {
      const me = data.user?.id
      if (!me || !supabase) return
      channel = supabase
        .channel('chat-notifications')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${me}` },
          async (payload) => {
            if (!readNotificationPrefs().social) return
            const row = payload.new as { sender_id?: string; body?: string }
            if (!row.sender_id) return
            const state = await fetchFriendsState()
            const sender = state.status === 'ready' ? state.users.find((user) => user.id === row.sender_id) : undefined
            await showBrowserNotification({
              title: `Pesan dari ${sender?.name ?? 'Teman'}`,
              body: row.body ?? 'Ada pesan baru untukmu.',
              href: `/app/messages/${sender?.username ?? ''}`,
              tag: `chat-${row.sender_id}`,
            })
          },
        )
        .subscribe()
    })

    return () => { if (channel && supabase) void supabase.removeChannel(channel) }
  }, [])

  return null
}
