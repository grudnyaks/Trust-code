import { describe, expect, it } from 'vitest'
import { allMaterials, assessmentCases, cheatSheets, libraryMaterials, trainers } from './content'

function unique(values: string[]) {
  return new Set(values).size === values.length
}

function positions(correct: number[]) {
  return Object.fromEntries([0, 1, 2, 3].map(index => [index, correct.filter(value => value === index).length]))
}

describe('learning catalogue integrity', () => {
  it('contains the complete connected programme', () => {
    expect(allMaterials).toHaveLength(62)
    expect(libraryMaterials).toHaveLength(56)
    expect(trainers).toHaveLength(20)
    expect(cheatSheets).toHaveLength(62)
    expect(assessmentCases).toHaveLength(8)
    expect(unique(allMaterials.map(item => item.id))).toBe(true)
    expect(unique(trainers.map(item => item.id))).toBe(true)
    expect(unique(cheatSheets.map(item => item.id))).toBe(true)
  })

  it('keeps material, cheat and trainer links valid', () => {
    const cheatIds = new Set(cheatSheets.map(item => item.id))
    const trainerIds = new Set(trainers.map(item => item.id))
    for (const material of allMaterials) {
      expect(cheatIds.has(material.cheatId)).toBe(true)
      expect(!material.trainerId || trainerIds.has(material.trainerId)).toBe(true)
      expect(material.practice.trim().length).toBeGreaterThan(20)
      expect(material.quiz.options[material.quiz.correct]).toBeTruthy()
    }
  })

  it('balances correct answers instead of placing them second everywhere', () => {
    expect(positions(allMaterials.map(item => item.quiz.correct))).toEqual({ 0: 21, 1: 21, 2: 20, 3: 0 })
    expect(positions(assessmentCases.map(item => item.correct))).toEqual({ 0: 2, 1: 3, 2: 2, 3: 1 })
    const trainerPositions = positions(trainers.flatMap(item => item.steps.map(step => step.correct)))
    expect(trainerPositions[0]).toBeGreaterThan(0)
    expect(trainerPositions[1]).toBeGreaterThan(0)
    expect(trainerPositions[2]).toBeGreaterThan(0)
  })

  it('keeps every trainer feedback aligned with its option', () => {
    for (const trainer of trainers) {
      for (const step of trainer.steps) {
        expect(step.options).toHaveLength(step.feedback.length)
        expect(step.feedback[step.correct].trim().length).toBeGreaterThan(10)
      }
    }
  })
})
