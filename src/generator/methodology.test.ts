import { describe, expect, it } from 'vitest'
import { methodologySources } from '../learning/methodology'
import { buildTrainerMethodologyHandout } from './methodology-export'
import { seminarBlocks, trainerCriteria, trainerGuide } from './methodology'

describe('trainer-only methodology integrity', () => {
  it('forms a timed practical seminar with guide and observation rubric', () => {
    expect(seminarBlocks).toHaveLength(8)
    expect(seminarBlocks.reduce((sum, block) => sum + block.minutes, 0)).toBe(270)
    expect(seminarBlocks.every(block => block.trainer.length > 60 && block.practice.length > 60 && block.evidence.length > 40)).toBe(true)
    expect(trainerGuide).toHaveLength(6)
    expect(trainerCriteria).toHaveLength(8)
    expect(trainerCriteria.every(criterion => criterion.levels.length === 3 && criterion.levels.every(level => level.length > 35))).toBe(true)
  })

  it('keeps all trainer source references valid', () => {
    const sourceIds = new Set(methodologySources.map(source => source.id))
    for (const block of seminarBlocks) for (const id of block.sourceIds) expect(sourceIds.has(id)).toBe(true)
    for (const criterion of trainerCriteria) for (const id of criterion.sourceIds) expect(sourceIds.has(id)).toBe(true)
  })

  it('exports a full trainer pack with participant appendix and no license secrets', () => {
    const html = buildTrainerMethodologyHandout()
    expect(html).toContain('Код доверия — тренерский пакет')
    expect(html).toContain('Только для тренера')
    expect(html).toContain('Подробный сценарий тренера')
    expect(html).toContain('Методичка тренера')
    expect(html).toContain('Критерии наблюдения тренера')
    expect(html).toContain('Рабочая тетрадь участника')
    expect(html).toContain('36 минут наблюдений')
    for (const criterion of trainerCriteria) expect(html).toContain(criterion.title)
    expect(html).not.toContain('<script')
    expect(html).not.toContain('TC1.')
    expect(html).not.toContain('SECRET_KEY_HEX=')
  })
})
