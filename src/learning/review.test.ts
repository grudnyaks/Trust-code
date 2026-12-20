import { describe, expect, it } from 'vitest'
import { allMaterials } from './content'
import { addDays, buildDailyPlan, completeDailySession, dueChoiceTasks, materialReviewTask, recordReviewResult, skillMap } from './review'
import { createLearningState, parseLearningState } from './state'

describe('spaced practice and error return', () => {
  it('moves successful answers through 1, 3 and 7 day intervals', () => {
    const today = '2026-12-20'
    const task = materialReviewTask(allMaterials[0])
    let state = createLearningState()
    state = recordReviewResult(state, task, true, today)
    expect(state.reviews[task.reviewId]).toMatchObject({ due: addDays(today, 1), stage: 1, interval: 1, attempts: 1, correct: 1 })
    state = recordReviewResult(state, task, true, addDays(today, 1))
    expect(state.reviews[task.reviewId]).toMatchObject({ due: addDays(today, 4), stage: 2, interval: 3 })
    state = recordReviewResult(state, task, true, addDays(today, 4))
    expect(state.reviews[task.reviewId]).toMatchObject({ due: addDays(today, 11), stage: 3, interval: 7 })
  })

  it('returns an error to the front of the daily plan and keeps one reflection task', () => {
    const today = '2026-12-20'
    const task = materialReviewTask(allMaterials[0])
    let state = createLearningState()
    state = recordReviewResult(state, task, false, today)
    expect(state.mistakes[task.reviewId].count).toBe(1)
    expect(dueChoiceTasks(state, today)[0].reviewId).toBe(task.reviewId)
    const plan = buildDailyPlan(state, today)
    expect(plan[0]).toMatchObject({ kind: 'choice', reviewId: task.reviewId })
    expect(plan).toHaveLength(3)
    expect(plan[2].kind).toBe('reflection')
  })

  it('does not increase a streak twice on the same date', () => {
    const today = '2026-12-20'
    let state = completeDailySession(createLearningState(), 2, 2, 'r1', today)
    expect(state.daily.streak).toBe(1)
    state = completeDailySession(state, 2, 2, 'r2', today)
    expect(state.daily.streak).toBe(1)
    state = completeDailySession(state, 1, 2, 'r3', addDays(today, 1))
    expect(state.daily.streak).toBe(2)
  })

  it('migrates the previous local progress and derives eight skill rows', () => {
    const migrated = parseLearningState({ schemaVersion: 2, theme: 'light', completed: ['l01'], trainerBest: { budget: 50 }, exam: { best: 80, passed: true, attempts: [] } })
    expect(migrated).toMatchObject({ schemaVersion: 3, theme: 'light', completed: ['l01'], trainerBest: { budget: 50 } })
    expect(migrated.reflections).toEqual([])
    expect(skillMap(migrated)).toHaveLength(8)
  })
})
