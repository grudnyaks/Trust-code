import { allMaterials, foundationMaterials, getMaterial, skillLabels, trainers } from './content'
import { branchingScenarios } from './practice-content'
import type { BranchingNode, BranchingScenario, LearningMaterial, LearningState, ReflectionEntry, Skill } from './types'
import type { Trainer, TrainerStep } from '../types'

export interface ChoiceTask {
  kind: 'choice'
  reviewId: string
  sourceId: string
  title: string
  context: string
  client?: string
  question: string
  options: string[]
  correct: number
  qualities: number[]
  feedback: string[]
  skills: Skill[]
}

export interface ReflectionTask {
  kind: 'reflection'
  material: LearningMaterial
}

export type DailyTask = ChoiceTask | ReflectionTask

const intervals = [1, 3, 7, 14, 30]
const skillIds = Object.keys(skillLabels) as Skill[]

export function dateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(key: string, amount: number): string {
  const date = new Date(`${key}T12:00:00`)
  date.setDate(date.getDate() + amount)
  return dateKey(date)
}

function dayNumber(key: string): number {
  return Math.floor(new Date(`${key}T12:00:00`).getTime() / 86400000)
}

export function materialReviewTask(material: LearningMaterial): ChoiceTask {
  return {
    kind: 'choice', reviewId: `material:${material.id}`, sourceId: material.id,
    title: material.title, context: material.subtitle, question: material.quiz.question,
    options: material.quiz.options, correct: material.quiz.correct,
    qualities: material.quiz.options.map((_, index) => index === material.quiz.correct ? 1 : 0),
    feedback: material.quiz.feedback ?? material.quiz.options.map((_, index) => `${index === material.quiz.correct ? 'Верно. ' : 'Пока не лучший ответ. '}${material.quiz.explanation}`),
    skills: material.skills,
  }
}

export function trainerReviewTask(trainer: Trainer, stepIndex: number): ChoiceTask {
  const step: TrainerStep = trainer.steps[stepIndex]
  return {
    kind: 'choice', reviewId: `trainer:${trainer.id}:${stepIndex}`, sourceId: trainer.id,
    title: trainer.title, context: `${trainer.persona} · шаг ${stepIndex + 1}`, client: step.client,
    question: step.prompt, options: step.options, correct: step.correct,
    qualities: step.options.map((_, index) => index === step.correct ? 1 : 0),
    feedback: step.feedback,
    skills: [...new Set(allMaterials.filter(material => material.trainerId === trainer.id).flatMap(material => material.skills))],
  }
}

export function branchReviewTask(scenario: BranchingScenario, node: BranchingNode): ChoiceTask {
  const best = Math.max(...node.options.map(option => option.quality))
  return {
    kind: 'choice', reviewId: `branch:${scenario.id}:${node.id}`, sourceId: scenario.id,
    title: scenario.title, context: `${scenario.persona} · ветвящийся диалог`, client: node.client,
    question: node.prompt, options: node.options.map(option => option.text),
    correct: node.options.findIndex(option => option.quality === best),
    qualities: node.options.map(option => option.quality), feedback: node.options.map(option => option.feedback),
    skills: scenario.skills,
  }
}

export function getChoiceTask(reviewId: string): ChoiceTask | undefined {
  const [kind, id, step] = reviewId.split(':')
  if (kind === 'material') {
    const material = getMaterial(id)
    return material ? materialReviewTask(material) : undefined
  }
  if (kind === 'trainer') {
    const trainer = trainers.find(item => item.id === id)
    const stepIndex = Number(step)
    return trainer && Number.isInteger(stepIndex) && trainer.steps[stepIndex] ? trainerReviewTask(trainer, stepIndex) : undefined
  }
  if (kind === 'branch') {
    const scenario = branchingScenarios.find(item => item.id === id)
    const node = scenario?.nodes[step]
    return scenario && node ? branchReviewTask(scenario, node) : undefined
  }
  return undefined
}

export function recordReviewResult(state: LearningState, task: ChoiceTask, success: boolean, today = dateKey()): LearningState {
  const previous = state.reviews[task.reviewId]
  const stage = success ? Math.min((previous?.stage ?? 0) + 1, intervals.length) : 0
  const interval = success ? intervals[Math.max(0, stage - 1)] : 0
  const updatedAt = new Date().toISOString()
  const reviews = {
    ...state.reviews,
    [task.reviewId]: {
      due: success ? addDays(today, interval) : today,
      stage, interval,
      attempts: (previous?.attempts ?? 0) + 1,
      correct: (previous?.correct ?? 0) + (success ? 1 : 0),
      lastResult: success ? 'correct' as const : 'wrong' as const,
      updatedAt,
    },
  }
  const mistakes = { ...state.mistakes }
  if (success) delete mistakes[task.reviewId]
  else mistakes[task.reviewId] = { count: (mistakes[task.reviewId]?.count ?? 0) + 1, lastAt: updatedAt }
  return { ...state, reviews, mistakes }
}

export function dueChoiceTasks(state: LearningState, today = dateKey()): ChoiceTask[] {
  return Object.keys(state.reviews)
    .filter(id => state.reviews[id].due <= today)
    .sort((a, b) => {
      const mistakeDifference = (state.mistakes[b]?.count ?? 0) - (state.mistakes[a]?.count ?? 0)
      return mistakeDifference || state.reviews[a].due.localeCompare(state.reviews[b].due) || a.localeCompare(b)
    })
    .map(getChoiceTask)
    .filter((task): task is ChoiceTask => Boolean(task))
}

export function buildDailyPlan(state: LearningState, today = dateKey()): DailyTask[] {
  const choices = dueChoiceTasks(state, today).slice(0, 2)
  const used = new Set(choices.map(task => task.reviewId))
  const catalogueOrder = new Map(allMaterials.map((material, index) => [material.id, index]))
  const orderedMaterials = [...allMaterials].sort((a, b) => {
    const aCompleted = state.completed.includes(a.id)
    const bCompleted = state.completed.includes(b.id)
    if (aCompleted !== bCompleted) return Number(aCompleted) - Number(bCompleted)
    if (!aCompleted) return catalogueOrder.get(a.id)! - catalogueOrder.get(b.id)!
    return ((dayNumber(today) + catalogueOrder.get(a.id)!) % allMaterials.length)
      - ((dayNumber(today) + catalogueOrder.get(b.id)!) % allMaterials.length)
  })
  for (const material of orderedMaterials) {
    if (choices.length >= 2) break
    const task = materialReviewTask(material)
    if (!used.has(task.reviewId)) { choices.push(task); used.add(task.reviewId) }
  }
  const reflectionMaterial = foundationMaterials.find(material => !state.completed.includes(material.id))
    ?? allMaterials[Math.abs(dayNumber(today)) % allMaterials.length]
  return [...choices, { kind: 'reflection', material: reflectionMaterial }]
}

export function completeDailySession(state: LearningState, correct: number, total: number, reflectionId?: string, today = dateKey()): LearningState {
  const previousDate = state.daily.lastCompletedDate
  const streak = previousDate === today
    ? Math.max(1, state.daily.streak)
    : previousDate === addDays(today, -1) ? state.daily.streak + 1 : 1
  return {
    ...state,
    daily: {
      streak,
      lastCompletedDate: today,
      history: [...state.daily.history, {
        date: today, completedAt: new Date().toISOString(), correct, total, reflectionId,
      }].slice(-120),
    },
  }
}

export function latestReflection(state: LearningState, materialId: string): ReflectionEntry | undefined {
  return [...state.reflections].reverse().find(entry => entry.materialId === materialId)
}

export interface SkillRow {
  id: Skill
  label: string
  score: number
  stage: string
  completed: number
  total: number
  reflections: number
}

export function skillMap(state: LearningState): SkillRow[] {
  return skillIds.map(skill => {
    const materials = allMaterials.filter(material => material.skills.includes(skill))
    const materialIds = new Set(materials.map(material => material.id))
    const completed = materials.filter(material => state.completed.includes(material.id)).length
    const assessed = state.reflections.filter(entry => materialIds.has(entry.materialId) && entry.scores)
    const reflectionRatio = assessed.length
      ? assessed.reduce((sum, entry) => sum + entry.scores!.reduce((a, b) => a + b, 0) / 6, 0) / assessed.length
      : 0
    const reviewRecords = Object.entries(state.reviews).filter(([id]) => getChoiceTask(id)?.skills.includes(skill))
    const attempts = reviewRecords.reduce((sum, [, review]) => sum + review.attempts, 0)
    const correct = reviewRecords.reduce((sum, [, review]) => sum + review.correct, 0)
    const reviewRatio = attempts ? correct / attempts : 0
    const completionRatio = materials.length ? completed / materials.length : 0
    const score = Math.round((completionRatio * .4 + reflectionRatio * .35 + reviewRatio * .25) * 100)
    return {
      id: skill, label: skillLabels[skill], score, completed, total: materials.length, reflections: assessed.length,
      stage: score >= 85 ? 'Свободно' : score >= 60 ? 'Уверенная практика' : score >= 30 ? 'Закрепление' : score > 0 ? 'Знакомство' : 'Не начат',
    }
  })
}
