import type { NotificationItem } from '@/types'

type NotificationSource = {
  streak: number
  activeDates: string[]
  completedLessons: string[]
  quizResults: { completedAt: string }[]
  claimedRewards: string[]
}

export function relativeTime(iso?: string): string {
  if (!iso) return 'Hari ini'
  const time = new Date(iso).getTime()
  if (!Number.isFinite(time)) return 'Hari ini'
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000))
  if (minutes < 1) return 'Baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'Kemarin' : `${days} hari lalu`
}

export function buildNotifications(source: NotificationSource): NotificationItem[] {
  const items: NotificationItem[] = []
  const lastQuiz = source.quizResults[source.quizResults.length - 1]?.completedAt
  const lastActive = source.activeDates[source.activeDates.length - 1]

  if (source.streak > 0) {
    items.push({
      id: `streak-${source.streak}`,
      type: 'achievement',
      title: `Streak ${source.streak} hari`,
      body: 'Konsistensi belajarmu terus berjalan. Jaga ritmenya hari ini.',
      time: relativeTime(lastActive ? `${lastActive}T00:00:00` : undefined),
      read: false,
      href: '/app/streak',
    })
  }

  if (source.completedLessons.length > 0) {
    items.push({
      id: `lesson-${source.completedLessons.length}`,
      type: 'learning',
      title: `${source.completedLessons.length} modul selesai`,
      body: 'Lihat perjalanan belajarmu dan lanjutkan dari modul berikutnya.',
      time: relativeTime(lastQuiz),
      read: false,
      href: '/app/journey',
    })
  }

  if (source.quizResults.length > 0) {
    items.push({
      id: `quiz-${source.quizResults.length}`,
      type: 'learning',
      title: `${source.quizResults.length} kuis dikerjakan`,
      body: 'Ringkasan skor dan pembahasan tersedia di skill passport.',
      time: relativeTime(lastQuiz),
      read: false,
      href: '/app/skill-passport',
    })
  }

  if (source.claimedRewards.length > 0) {
    items.push({
      id: `reward-${source.claimedRewards.length}`,
      type: 'achievement',
      title: `${source.claimedRewards.length} reward diklaim`,
      body: 'Quest yang kamu selesaikan memberi tambahan XP.',
      time: 'Hari ini',
      read: false,
      href: '/app/quest',
    })
  }

  return items
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied'
  if (Notification.permission !== 'default') return Notification.permission
  return Notification.requestPermission()
}

type BrowserNotification = {
  title: string
  body: string
  href?: string
  tag?: string
}

export async function showBrowserNotification({ title, body, href = '/app/notifications', tag = 'evenlyns' }: BrowserNotification) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return

  const options: NotificationOptions = {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag,
    data: { url: href },
  }

  try {
    const registration = await navigator.serviceWorker?.ready
    if (registration?.showNotification) {
      await registration.showNotification(title, options)
      return
    }
  } catch {
    // Fallback ke Notification API bawaan browser.
  }
  new Notification(title, options)
}
