export const SPLASH_DAILY_KEY = 'trust-code-splash-day-v1'

export function localDayKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function shouldShowSplashOnDay(storedDay: string | null, now = new Date()): boolean {
  return storedDay !== localDayKey(now)
}

export function shouldShowSplashToday(now = new Date()): boolean {
  try { return shouldShowSplashOnDay(localStorage.getItem(SPLASH_DAILY_KEY), now) }
  catch { return true }
}

export function markSplashSeenToday(now = new Date()): void {
  try { localStorage.setItem(SPLASH_DAILY_KEY, localDayKey(now)) }
  catch { /* Заставка всё равно закроется, даже если хранилище запрещено. */ }
}
