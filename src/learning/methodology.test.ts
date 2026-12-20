import { describe, expect, it } from 'vitest'
import { allMaterials, modelMaterials } from './content'
import { buildMethodologyHandout } from './methodology-export'
import {
  methodologyEditorial,
  methodologySources,
  participantProgram,
  workbookExercises,
} from './methodology'

function unique(values: string[]) {
  return new Set(values).size === values.length
}

describe('participant methodology integrity', () => {
  it('covers every communication model with sources, adaptation and boundaries', () => {
    expect(methodologySources).toHaveLength(8)
    expect(methodologySources.map(source => source.id)).toEqual(modelMaterials.map(material => material.id))
    expect(unique(methodologySources.map(source => source.id))).toBe(true)
    for (const source of methodologySources) {
      expect(source.links.length).toBeGreaterThan(0)
      expect(source.links.every(link => link.url.startsWith('https://'))).toBe(true)
      expect(source.citation.length).toBeGreaterThan(50)
      expect(source.adapted.length).toBeGreaterThanOrEqual(3)
      expect(source.boundaries.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('keeps every related lesson and programme source reference valid', () => {
    const materialIds = new Set(allMaterials.map(material => material.id))
    const sourceIds = new Set(methodologySources.map(source => source.id))
    for (const source of methodologySources) {
      expect(source.materialIds.length).toBeGreaterThanOrEqual(2)
      for (const id of source.materialIds) expect(materialIds.has(id)).toBe(true)
    }
    expect(participantProgram).toHaveLength(8)
    for (const block of participantProgram) {
      for (const id of block.sourceIds) expect(sourceIds.has(id)).toBe(true)
    }
    expect(workbookExercises).toHaveLength(6)
    expect(workbookExercises.every(exercise => exercise.steps.length >= 4 && exercise.fields.length >= 4)).toBe(true)
    for (const exercise of workbookExercises) {
      for (const id of exercise.sourceIds) expect(sourceIds.has(id)).toBe(true)
    }
  })

  it('states editorial status without claiming independent validation', () => {
    expect(methodologyEditorial.author).toBe('Сергей Грудняк')
    expect(methodologyEditorial.editor).toBe('Сергей Грудняк')
    expect(methodologyEditorial.edition).toBe('1.0')
    expect(methodologyEditorial.independentReview).toContain('пока не проводилось')
    expect(methodologyEditorial.review).toContain('пилота')
  })

  it('exports only participant materials without trainer instructions or assessment rules', () => {
    const html = buildMethodologyHandout()
    expect(html).toContain('<!doctype html>')
    expect(html).toContain('Код доверия — материалы участника')
    expect(html).toContain('Независимое методическое рецензирование пока не проводилось')
    for (const source of methodologySources) expect(html).toContain(source.title)
    for (const block of participantProgram) expect(html).toContain(block.title)
    for (const exercise of workbookExercises) expect(html).toContain(exercise.title)
    expect(html).not.toContain('Действия тренера')
    expect(html).not.toContain('Методичка тренера')
    expect(html).not.toContain('Критические нарушения')
    expect(html).not.toContain('Пока не продемонстрировано')
    expect(html).not.toContain('каждый из восьми критериев')
    expect(html).not.toContain('36 минут наблюдений')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('TC1.')
  })
})
