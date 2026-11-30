import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store/useAppStore'
import type { NotificationItem } from '@/types'
import { buildNotifications, relativeTime } from './notifications'
import { fetchFriendsState, type FriendsState } from './friends'
import { fetchRecentIncoming, type RecentIncoming } from './messages'
import { useRealtimeRefresh } from './useRealtimeRefresh'

export function useNotificationFeed() {
  const [friends, setFriends] = useState<FriendsState | null>(null)
  const [messages, setMessages] = useState<RecentIncoming[]>([])
  const readIds = useAppStore((state) => state.notificationsRead)
  const streak = useAppStore((state) => state.user?.streak ?? 0)
  const activeDates = useAppStore((state) => state.activeDates)
  const completedLessons = useAppStore((state) => state.completedLessons)
  const quizResults = useAppStore((state) => state.quizResults)
  const claimedRewards = useAppStore((state) => state.claimedRewards)

  const refresh = useCallback(async () => {
    const [friendState, incoming] = await Promise.all([fetchFriendsState(), fetchRecentIncoming()])
    setFriends(friendState)
    setMessages(incoming)
  }, [])

  const meId = friends?.status === 'ready' ? friends.meId : null
  const handleRealtime = useCallback(() => { void refresh() }, [refresh])
  useRealtimeRefresh(meId, handleRealtime)
  useEffect(() => { void refresh() }, [refresh])

  const items = useMemo(() => {
    const activity = buildNotifications({ streak, activeDates, completedLessons, quizResults, claimedRewards })
    if (friends?.status !== 'ready') return activity

    const friendItems: NotificationItem[] = friends.incoming.map((request) => {
      const sender = friends.users.find((user) => user.id === request.requesterId)
      const name = sender?.name ?? 'Seseorang'
      return {
        id: `friend-${request.id}`,
        type: 'social',
        title: `${name} ingin berteman`,
        body: `@${sender?.username ?? 'learner'} mengirim permintaan pertemanan. Buka Friends untuk menerima atau menolak.`,
        time: relativeTime(request.createdAt),
        read: false,
        href: '/app/friends',
      }
    })

    const messageItems: NotificationItem[] = messages.map((message) => {
      const sender = friends.users.find((user) => user.id === message.senderId)
      return {
        id: `chat-${message.id}`,
        type: 'social',
        title: `${sender?.name ?? 'Teman'} mengirim pesan`,
        body: message.body,
        time: relativeTime(message.createdAt),
        read: false,
        href: `/app/messages/${sender?.username ?? ''}`,
      }
    })

    return [...messageItems, ...friendItems, ...activity]
  }, [friends, messages, streak, activeDates, completedLessons, quizResults, claimedRewards])

  const unread = items.filter((item) => !readIds.includes(item.id)).length
  return { items, unread }
}
