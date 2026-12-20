import { describe, expect, it } from 'vitest'
import { localDayKey, shouldShowSplashOnDay } from './splash'

describe('daily splash', () => {
  it('uses the local calendar day rather than UTC', () => {
    const date = new Date(2026, 11, 21, 23, 55)
    expect(localDayKey(date)).toBe('2026-12-21')
  })

  it('shows once after a new day begins and hides after the marker is saved', () => {
    const morning = new Date(2026, 11, 21, 8, 0)
    expect(shouldShowSplashOnDay(null, morning)).toBe(true)
    expect(shouldShowSplashOnDay('2026-12-20', morning)).toBe(true)
    expect(shouldShowSplashOnDay('2026-12-21', morning)).toBe(false)
  })

  it('shows again tomorrow without clearing any learning data', () => {
    const tomorrow = new Date(2026, 11, 22, 0, 5)
    expect(shouldShowSplashOnDay('2026-12-21', tomorrow)).toBe(true)
    expect(shouldShowSplashOnDay('2026-12-22', tomorrow)).toBe(false)
  })
})
