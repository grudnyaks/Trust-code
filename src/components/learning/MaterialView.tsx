import { useState } from 'react'
import { ArrowRight, Bookmark, BookmarkCheck, Check, CheckCircle2, MessagesSquare, NotebookText, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../Modal'
import { getModule, skillLabels } from '../../learning/content'
import { materialReviewTask, latestReflection, recordReviewResult } from '../../learning/review'
import { useLearning } from '../../learning/state'
import type { LearningMaterial } from '../../learning/types'
import { ReflectionPractice } from './ReflectionPractice'

interface MaterialViewProps {
  material: LearningMaterial
  onClose: () => void
  onTrainer: (id: string) => void
  onBranching: (id: string) => void
  onCheat: (id: string) => void
}

export function MaterialView({ material, onClose, onTrainer, onBranching, onCheat }: MaterialViewProps) {
  const { state, update, toggleBookmark } = useLearning()
  const [selected, setSelected] = useState<number>()
  const complete = state.completed.includes(material.id)
  const practiced = Boolean(latestReflection(state, material.id)?.scores)
  const bookmarked = state.bookmarks.includes(material.id)
  const module = getModule(material.moduleId)
  const answeredCorrectly = selected === material.quiz.correct

  function selectQuiz(index: number) {
    setSelected(index)
    update(current => recordReviewResult(current, materialReviewTask(material), index === material.quiz.correct))
  }

  function finish() {
    update(current => ({
      ...current,
      completed: current.completed.includes(material.id) ? current.completed : [...current.completed, material.id],
      lastMaterialId: material.id,
    }))
    toast.success(complete ? 'Повторение завершено' : 'Материал отмечен пройденным')
    onClose()
  }

  return <Modal open onClose={onClose} title={material.title} description={`${module.title} · ${material.minutes} минут`} wide>
    <article className="learning-article">
      <div className="article-meta">
        <span>{material.level}</span><span>{module.shortTitle}</span>{material.skills.map(skill => <span key={skill}>{skillLabels[skill]}</span>)}
        <button className={`bookmark-inline ${bookmarked ? 'active' : ''}`} onClick={() => toggleBookmark(material.id)} aria-label={bookmarked ? 'Убрать из закладок' : 'Добавить в закладки'}>
          {bookmarked ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}{bookmarked ? 'В закладках' : 'В закладки'}
        </button>
      </div>
      <p className="article-lead">{material.subtitle}</p>

      <section className="article-task"><span className="article-section-number">01</span><div><h3>Задача специалиста</h3><p>{material.task}</p></div></section>
      <section className="article-principle"><span className="eyebrow">02 · Принцип</span><blockquote>{material.principle}</blockquote></section>

      <section className="article-block"><span className="article-section-number">03</span><div className="article-block-content"><h3>Разбор по шагам</h3><ol className="material-steps">{material.steps.map(step => <li key={step.title}><strong>{step.title}</strong><p>{step.text}</p></li>)}</ol></div></section>

      <section className="article-block"><span className="article-section-number">04</span><div className="article-block-content"><h3>Хороший диалог</h3><div className="good-dialogue">{material.dialogue.map((turn, index) => <div className={`dialogue-turn ${turn.speaker === 'Клиент' ? 'client' : ''}`} key={`${turn.speaker}-${index}`}><span>{turn.speaker}</span><p>{turn.text}</p></div>)}</div></div></section>

      <section className="article-block"><span className="article-section-number">05</span><div className="article-block-content"><h3>Антипример</h3><div className="anti-example"><span>Не так</span><p>{material.antiExample}</p></div></div></section>

      <section className="article-block"><span className="article-section-number">06</span><div className="article-block-content"><h3>Типичные ошибки</h3><ul className="mistake-list">{material.mistakes.map(mistake => <li key={mistake}>{mistake}</li>)}</ul></div></section>

      <section className="article-practice"><span className="eyebrow">07 · Практическое задание</span><h3>Сформулируйте ответ своими словами</h3><p>{material.practice}</p><ReflectionPractice material={material} /></section>

      <section className="article-quiz"><span className="eyebrow">08 · Проверка понимания</span><h3>{material.quiz.question}</h3><div className="answer-list">{material.quiz.options.map((option, index) => <button key={option} className={`answer-option ${selected === index ? 'selected' : ''} ${selected !== undefined && index === material.quiz.correct ? 'correct' : ''} ${selected === index && index !== material.quiz.correct ? 'incorrect' : ''}`} onClick={() => selectQuiz(index)} disabled={answeredCorrectly || complete}><span>{String.fromCharCode(1040 + index)}</span>{option}</button>)}</div>{selected !== undefined && <div className={`answer-feedback ${answeredCorrectly ? 'success' : ''}`}>{answeredCorrectly ? <CheckCircle2 size={20} /> : <XCircle size={20} />}<p>{material.quiz.feedback?.[selected] ?? material.quiz.explanation}{!answeredCorrectly && ' Попробуйте другой ответ.'}</p></div>}</section>

      <section className="article-links"><span className="eyebrow">09–10 · Закрепление</span><div className="article-link-grid"><button onClick={() => onCheat(material.cheatId)}><NotebookText size={19} /><span><strong>Открыть шпаргалку</strong><small>Короткие опоры и рабочая фраза</small></span><ArrowRight size={17} /></button>{material.trainerId && <button onClick={() => onTrainer(material.trainerId!)}><MessagesSquare size={19} /><span><strong>Перейти к тренажёру</strong><small>Отработать решение в диалоге</small></span><ArrowRight size={17} /></button>}{material.branchingId && <button onClick={() => onBranching(material.branchingId!)}><MessagesSquare size={19} /><span><strong>Развилки в диалоге</strong><small>Посмотреть, к чему приводят разные ответы</small></span><ArrowRight size={17} /></button>}</div></section>

      <div className="article-finish"><p>{complete ? 'Материал уже в пройденных. Повторение не ухудшает прогресс.' : 'Для завершения сохраните формулировку, пройдите самооценку и выберите верный ответ.'}</p><button className="primary-button" disabled={!complete && (!practiced || !answeredCorrectly)} onClick={finish}>{complete ? 'Завершить повторение' : 'Отметить пройденным'} <Check size={18} /></button></div>
    </article>
  </Modal>
}
