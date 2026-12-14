export type LearningPage = 'route' | 'library' | 'practice' | 'cheats'
export type ModuleId = 'foundation' | 'models' | 'clients' | 'care' | 'sales' | 'consultation' | 'support' | 'boundaries'
export type Skill = 'contact' | 'listening' | 'explanation' | 'choice' | 'price' | 'emotions' | 'followup' | 'ethics'
export type Level = 'Базовый' | 'Практика' | 'Продвинутый'

export interface LearningModule {
  id: ModuleId
  index: string
  title: string
  shortTitle: string
  description: string
}

export interface MaterialStep {
  title: string
  text: string
}

export interface DialogueTurn {
  speaker: 'Специалист' | 'Клиент'
  text: string
}

export interface MaterialQuiz {
  question: string
  options: string[]
  correct: number
  explanation: string
}

export interface LearningMaterial {
  id: string
  moduleId: ModuleId
  order: number
  title: string
  subtitle: string
  minutes: number
  level: Level
  skills: Skill[]
  topics: string[]
  tags: string[]
  task: string
  principle: string
  steps: MaterialStep[]
  dialogue: DialogueTurn[]
  antiExample: string
  mistakes: string[]
  practice: string
  quiz: MaterialQuiz
  cheatId: string
  trainerId?: string
}

export interface CheatSheet {
  id: string
  title: string
  summary: string
  points: string[]
  phrase: string
  materialIds: string[]
}

export interface ExamAttempt {
  date: string
  score: number
}

export interface LearningState {
  schemaVersion: 2
  theme: 'dark' | 'light'
  completed: string[]
  bookmarks: string[]
  lastMaterialId?: string
  trainerBest: Record<string, number>
  exam: {
    best: number
    passed: boolean
    attempts: ExamAttempt[]
  }
}
