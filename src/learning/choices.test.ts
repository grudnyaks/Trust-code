import { describe, expect, it } from 'vitest'
import { withCorrectAnswerAt } from './choices'

describe('withCorrectAnswerAt', () => {
  const question = {
    options: ['Первый вариант', 'Верный вариант', 'Третий вариант'],
    correct: 1,
    feedback: ['Первый разбор', 'Верный разбор', 'Третий разбор'],
  }

  it('moves the answer and its feedback without changing the source', () => {
    const moved = withCorrectAnswerAt(question, 0)
    expect(moved.correct).toBe(0)
    expect(moved.options).toEqual(['Верный вариант', 'Первый вариант', 'Третий вариант'])
    expect(moved.feedback).toEqual(['Верный разбор', 'Первый разбор', 'Третий разбор'])
    expect(question.correct).toBe(1)
    expect(question.options[1]).toBe('Верный вариант')
  })

  it('supports every position and wraps indices deterministically', () => {
    for (const target of [0, 1, 2, 3, 4, 5, -1]) {
      const moved = withCorrectAnswerAt(question, target)
      expect(moved.options[moved.correct]).toBe('Верный вариант')
      expect(moved.feedback[moved.correct]).toBe('Верный разбор')
      expect(moved.options).toHaveLength(3)
      expect(new Set(moved.options).size).toBe(3)
    }
  })

  it('rejects broken correctness markers', () => {
    expect(() => withCorrectAnswerAt({ options: ['А', 'Б'], correct: 2 }, 0)).toThrow()
  })
})
