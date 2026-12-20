import { describe, expect, it } from 'vitest'
import { branchingScenarios, deepeningMaterials } from './practice-content'

describe('branching practice catalogue', () => {
  it('contains complete linked scenarios with specific feedback', () => {
    expect(branchingScenarios).toHaveLength(3)
    for (const scenario of branchingScenarios) {
      expect(scenario.nodes[scenario.start]).toBeTruthy()
      for (const node of Object.values(scenario.nodes)) {
        expect(node.options.length).toBeGreaterThanOrEqual(2)
        expect(node.options.some(option => option.quality === 2)).toBe(true)
        for (const option of node.options) {
          expect(option.feedback.length).toBeGreaterThan(30)
          expect(Boolean(scenario.nodes[option.next] || scenario.outcomes[option.next])).toBe(true)
        }
      }
    }
  })

  it('adds six complete materials with distractor-specific explanations', () => {
    expect(deepeningMaterials).toHaveLength(6)
    expect(new Set(deepeningMaterials.map(material => material.id)).size).toBe(6)
    for (const material of deepeningMaterials) {
      expect(material.steps.length).toBeGreaterThanOrEqual(3)
      expect(material.quiz.feedback).toHaveLength(material.quiz.options.length)
      expect(material.practice.length).toBeGreaterThan(60)
    }
  })
})
