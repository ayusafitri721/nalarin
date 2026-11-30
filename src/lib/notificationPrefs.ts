export interface NotificationPrefs {
  learning: boolean
  social: boolean
  achievement: boolean
  browser: boolean
}

const KEY = 'nalarin:notification-prefs'

const defaults: NotificationPrefs = {
  learning: true,
  social: true,
  achievement: true,
  browser: false,
}

export function readNotificationPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaults
    return { ...defaults, ...JSON.parse(raw) }
  } catch {
    return defaults
  }
}

export function writeNotificationPrefs(prefs: NotificationPrefs) {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* storage opsional */ }
}
