import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, LockKeyhole, RotateCcw } from 'lucide-react'
import { examCases, introModels } from '../data'
import { useAppState } from '../state'
import { Personalization } from './Personalization'
import { Button } from './ui/button'

type Stage = 'learning' | 'exam' | 'cabinet'
const stages: { id: Stage; label: string }[] = [
  { id: 'learning', label: 'Модели' },
  { id: 'exam', label: 'Знания' },
  { id: 'cabinet', label: 'Кабинет' },
]

export function FirstRun() {
  const { state, update } = useAppState()
  const [stage, setStage] = useState<Stage>(() => {
    if (!introModels.every(model => state.introModelsViewed.includes(model.id))) return 'learning'
    if (!state.exam.passed) return 'exam'
    return 'cabinet'
  })
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<{ correct: number; percent: number; passed: boolean } | null>(null)

  const goTo = (next: Stage) => {
    setStage(next)
    setResult(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const markModel = (id: string) => update(current => ({
    ...current,
    introModelsViewed: current.introModelsViewed.includes(id)
      ? current.introModelsViewed
      : [...current.introModelsViewed, id],
  }))

  const finishExam = () => {
    const correct = examCases.reduce((sum, item) => sum + (answers[item.id] === item.correct ? 1 : 0), 0)
    const percent = Math.round(correct / examCases.length * 100)
    const passed = percent >= 80
    update(current => ({
      ...current,
      exam: {
        best: Math.max(current.exam.best, percent),
        passed: current.exam.passed || passed,
        attempts: [{ date: new Date().toISOString(), score: percent }, ...current.exam.attempts].slice(0, 5),
      },
    }))
    setResult({ correct, percent, passed })
  }

  const activeIndex = stages.findIndex(item => item.id === stage)
  const introComplete = introModels.every(model => state.introModelsViewed.includes(model.id))

  return (
    <main className="first-run">
      <header className="first-run-header">
        <div className="brand-mark"><span className="brand-symbol">КД</span><span><strong>Код доверия</strong><small>После семинара — в рабочую практику</small></span></div>
        <button type="button" className="text-button" onClick={() => update({ activated: false })}><ArrowLeft size={16} /> К коду доступа</button>
      </header>

      <div className="first-run-shell">
        <ol className="first-run-progress" aria-label="Этапы первичной настройки">
          {stages.map((item, index) => (
            <li key={item.id} className={`${index === activeIndex ? 'active' : ''} ${index < activeIndex ? 'done' : ''}`}>
              <span>{index < activeIndex ? <Check size={14} /> : index + 1}</span><small>{item.label}</small>
            </li>
          ))}
        </ol>

        {stage === 'learning' && (
          <section className="first-run-section">
            <div className="eyebrow"><BookOpen size={15} /> Короткое введение после семинара</div>
            <h1>Четыре опоры спокойной консультации</h1>
            <p className="hero-copy">Это не скрипты продаж, а способы понять запрос, вместе выбрать решение и проверить, что договорённости ясны. Откройте каждую модель и отметьте изучение.</p>
            <div className="intro-models">
              {introModels.map((model, index) => {
                const viewed = state.introModelsViewed.includes(model.id)
                return (
                  <article className={`intro-model ${viewed ? 'viewed' : ''}`} key={model.id}>
                    <div className="intro-model-number">0{index + 1}</div>
                    <div className="intro-model-copy">
                      <span className="kicker">{model.subtitle}</span>
                      <h2>{model.title}</h2>
                      <p>{model.text}</p>
                      <div className="model-use"><strong>Когда пригодится</strong><span>{model.use}</span></div>
                      <div className="intro-example"><strong>Пример</strong><span>{model.example}</span></div>
                    </div>
                    <Button type="button" variant={viewed ? 'outline' : 'default'} onClick={() => markModel(model.id)} disabled={viewed}>
                      {viewed ? <><CheckCircle2 size={17} /> Изучено</> : <>Разобрался <ArrowRight size={16} /></>}
                    </Button>
                  </article>
                )
              })}
            </div>
            <div className="first-run-footer">
              <span>{introModels.filter(model => state.introModelsViewed.includes(model.id)).length} из {introModels.length} моделей изучено</span>
              <Button type="button" onClick={() => goTo('exam')} disabled={!introComplete}>
                Перейти к проверке знаний <ArrowRight size={17} />
              </Button>
            </div>
          </section>
        )}

        {stage === 'exam' && (
          <section className="first-run-section">
            <div className="eyebrow"><LockKeyhole size={15} /> Проверка знаний · порог 80%</div>
            <h1>Пять ситуаций из практики</h1>
            <p className="hero-copy">Здесь проверяется только понимание материала. Результат не влияет на персонализацию кабинета. Можно пересдать без ограничений.</p>
            <div className="first-run-exam">
              {examCases.map((item, index) => (
                <fieldset className="exam-question" key={item.id}>
                  <legend><span>0{index + 1}</span>{item.situation}</legend>
                  <p>{item.question}</p>
                  {item.options.map((option, optionIndex) => (
                    <label className={`exam-option ${answers[item.id] === optionIndex ? 'selected' : ''}`} key={option}>
                      <input
                        type="radio"
                        name={`intro-${item.id}`}
                        checked={answers[item.id] === optionIndex}
                        onChange={() => { setAnswers(current => ({ ...current, [item.id]: optionIndex })); setResult(null) }}
                        disabled={Boolean(result)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                  {result && <div className={`answer-explanation ${answers[item.id] === item.correct ? 'correct' : 'wrong'}`}>{item.explanation}</div>}
                </fieldset>
              ))}
            </div>
            {result && (
              <div className={`exam-result ${result.passed ? 'passed' : ''}`}>
                {result.passed ? <CheckCircle2 size={30} /> : <RotateCcw size={30} />}
                <div><span className="kicker">Результат проверки</span><h2>{result.percent}%</h2><p>{result.correct} из {examCases.length}. {result.passed ? 'Материал освоен — можно перейти к настройке рабочего кабинета.' : 'Для перехода дальше нужно не меньше 80%. Разберите пояснения и попробуйте снова.'}</p></div>
              </div>
            )}
            <div className="first-run-footer">
              <Button type="button" variant="ghost" onClick={() => goTo('learning')}><ArrowLeft size={16} /> Вернуться к моделям</Button>
              {!result && <Button type="button" onClick={finishExam} disabled={Object.keys(answers).length !== examCases.length}>Проверить ответы <ArrowRight size={17} /></Button>}
              {result && !result.passed && <Button type="button" onClick={() => { setAnswers({}); setResult(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><RotateCcw size={16} /> Пройти заново</Button>}
              {result?.passed && <Button type="button" onClick={() => goTo('cabinet')}>Настроить рабочий кабинет <ArrowRight size={17} /></Button>}
            </div>
          </section>
        )}

        {stage === 'cabinet' && <Personalization onComplete={() => undefined} onCancel={() => goTo('exam')} />}
      </div>
    </main>
  )
}
