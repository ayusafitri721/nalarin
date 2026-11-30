import { useEffect, useRef } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { readNotificationPrefs } from '@/lib/notificationPrefs'
import { showBrowserNotification } from '@/lib/notifications'

export function NotificationBridge() {
  const streak = useAppStore((s) => s.user?.streak ?? 0)
  const lessons = useAppStore((s) => s.completedLessons.length)
  const quizzes = useAppStore((s) => s.quizResults.length)
  const rewards = useAppStore((s) => s.claimedRewards.length)

  const previous = useRef({ streak, lessons, quizzes, rewards })

  useEffect(() => {
    const before = previous.current
    previous.current = { streak, lessons, quizzes, rewards }
    const prefs = readNotificationPrefs()
    if (!prefs.browser) return

    if (streak > before.streak && prefs.achievement) {
      void showBrowserNotification({
        title: `Streak ${streak} hari`,
        body: 'Konsistensi belajarmu terus berjalan.',
        href: '/app/streak',
        tag: `streak-${streak}`,
      })
    }
    if (lessons > before.lessons && prefs.learning) {
      void showBrowserNotification({
        title: `${lessons} modul selesai`,
        body: 'Lanjutkan perjalanan belajarmu dari modul berikutnya.',
        href: '/app/journey',
        tag: `lesson-${lessons}`,
      })
    }
    if (quizzes > before.quizzes && prefs.learning) {
      void showBrowserNotification({
        title: `${quizzes} kuis dikerjakan`,
        body: 'Lihat skor dan pembahasan di skill passport.',
        href: '/app/skill-passport',
        tag: `quiz-${quizzes}`,
      })
    }
    if (rewards > before.rewards && prefs.achievement) {
      void showBrowserNotification({
        title: `${rewards} reward diklaim`,
        body: 'Quest yang kamu selesaikan memberi tambahan XP.',
        href: '/app/quest',
        tag: `reward-${rewards}`,
      })
    }
  }, [streak, lessons, quizzes, rewards])

  return null
}
