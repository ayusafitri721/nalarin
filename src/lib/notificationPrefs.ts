export interface NotificationPrefs {
  learning: boolean
  social: boolean
  achievement: boolean
  browser: boolean
}

export type PrefsScope = 'user' | 'admin'

const defaults: NotificationPrefs = {
  learning: true,
  social: true,
  achievement: true,
  browser: false,
}

const keyFor = (scope: PrefsScope) => scope === 'admin'
  ? 'evenlyns:admin-notification-prefs'
  : 'evenlyns:notification-prefs'

export function readNotificationPrefs(scope: PrefsScope = 'user'): NotificationPrefs {
  try {
    const raw = localStorage.getItem(keyFor(scope))
    if (!raw) return defaults
    return { ...defaults, ...JSON.parse(raw) }
  } catch {
    return defaults
  }
}

export function writeNotificationPrefs(prefs: NotificationPrefs, scope: PrefsScope = 'user') {
  try { localStorage.setItem(keyFor(scope), JSON.stringify(prefs)) } catch { /* storage opsional */ }
}
