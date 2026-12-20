import { useState } from 'react'
import { ArrowRight, GitBranch, RotateCcw } from 'lucide-react'
import Modal from '../Modal'
import { branchReviewTask, recordReviewResult } from '../../learning/review'
import { useLearning } from '../../learning/state'
import type { BranchingScenario } from '../../learning/types'

interface PathItem {
  nodeId: string
  optionIndex: number
}

export function BranchingTrainerView({ scenario, onClose }: { scenario: BranchingScenario; onClose: () => void }) {
  const { update } = useLearning()
  const [nodeId, setNodeId] = useState(scenario.start)
  const [path, setPath] = useState<PathItem[]>([])
  const [selected, setSelected] = useState<number>()
  const [qualityTotal, setQualityTotal] = useState(0)
  const [outcomeId, setOutcomeId] = useState<string>()
  const node = scenario.nodes[nodeId]
  const percent = path.length ? Math.round(qualityTotal / (path.length * 2) * 100) : 0

  function choose(index: number) {
    if (selected !== undefined) return
    setSelected(index)
    const quality = node.options[index].quality
    setQualityTotal(value => value + quality)
    setPath(value => [...value, { nodeId, optionIndex: index }])
    update(state => recordReviewResult(state, branchReviewTask(scenario, node), quality > 0))
  }

  function next() {
    if (selected === undefined) return
    const nextId = node.options[selected].next
    if (scenario.nodes[nextId]) {
      setNodeId(nextId)
      setSelected(undefined)
      return
    }
    const finalPercent = Math.round(qualityTotal / (path.length * 2) * 100)
    update(state => ({ ...state, branchingBest: { ...state.branchingBest, [scenario.id]: Math.max(state.branchingBest[scenario.id] ?? 0, finalPercent) } }))
    setOutcomeId(nextId)
  }

  function restart() {
    setNodeId(scenario.start)
    setPath([])
    setSelected(undefined)
    setQualityTotal(0)
    setOutcomeId(undefined)
  }

  const outcome = outcomeId ? scenario.outcomes[outcomeId] : undefined

  return <Modal open onClose={onClose} title={scenario.title} description={`${scenario.persona} · вымышленная ситуация с развилками`} wide>
    {!outcome ? <div className="branching-dialogue">
      <div className="branching-route"><GitBranch size={18} /><span>Решение {path.length + 1}</span><div>{path.map((item, index) => <i key={index} className={scenario.nodes[item.nodeId].options[item.optionIndex].quality === 0 ? 'weak' : ''} />)}<i className="current" /></div></div>
      {path.length > 0 && <div className="branching-history">{path.slice(-2).map((item, index) => {
        const previousNode = scenario.nodes[item.nodeId]
        return <div key={`${item.nodeId}-${index}`}><span>Клиент</span><p>{previousNode.client}</p><span>Ваш ответ</span><p>{previousNode.options[item.optionIndex].text}</p></div>
      })}</div>}
      <div className="client-replica"><span>Клиент</span><p>{node.client}</p></div>
      <h2>{node.prompt}</h2>
      <div className="answer-list">{node.options.map((option, index) => <button key={option.text} className={`answer-option ${selected === index ? 'selected' : ''} ${selected !== undefined && option.quality === 2 ? 'correct' : ''} ${selected === index && option.quality === 0 ? 'incorrect' : ''}`} disabled={selected !== undefined} onClick={() => choose(index)}><span>{String.fromCharCode(1040 + index)}</span>{option.text}</button>)}</div>
      {selected !== undefined && <div className={`answer-feedback ${node.options[selected].quality > 0 ? 'success' : ''}`}><p>{node.options[selected].feedback}</p>{node.options[selected].quality === 1 && <small>Рабочий вариант, но в разборе есть более точный путь.</small>}</div>}
      <div className="trainer-footer"><span>Выбор влияет на следующую реплику</span><button className="primary-button" disabled={selected === undefined} onClick={next}>{selected !== undefined && scenario.outcomes[node.options[selected].next] ? 'Завершить разбор' : 'Дальше'} <ArrowRight size={17} /></button></div>
    </div> : <div className="branching-result">
      <span className="eyebrow">Итог ветки · {percent}%</span>
      <GitBranch size={44} strokeWidth={1.1} />
      <h2>{outcome.title}</h2>
      <p>{outcome.text}</p>
      <div className="branching-decisions"><h3>Ваш путь</h3>{path.map((item, index) => {
        const decision = scenario.nodes[item.nodeId].options[item.optionIndex]
        return <div key={`${item.nodeId}-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><p>{decision.text}</p><small>{decision.quality === 2 ? 'Точный ответ' : decision.quality === 1 ? 'Рабочий вариант' : 'Стоит повторить'}</small></div>
      })}</div>
      <p className="branching-note">Процент описывает только выбранные варианты в этом сценарии и не оценивает вашу реальную консультацию.</p>
      <div className="modal-actions centered-actions"><button className="outline-button" onClick={restart}><RotateCcw size={17} /> Пройти другую ветку</button><button className="primary-button" onClick={onClose}>К тренажёрам</button></div>
    </div>}
  </Modal>
}
