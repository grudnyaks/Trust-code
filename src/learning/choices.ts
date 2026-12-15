export interface ChoiceQuestion {
  options: string[]
  correct: number
  feedback?: string[]
}

/**
 * Moves the correct answer to a deliberate position while preserving every
 * option and its feedback. A balanced catalogue prevents positional guessing.
 */
export function withCorrectAnswerAt<T extends ChoiceQuestion>(question: T, requestedIndex: number): T {
  const { options, correct } = question
  if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) {
    throw new Error('Правильный ответ выходит за пределы списка вариантов')
  }
  if (options.length < 2) throw new Error('Для проверки нужны минимум два варианта ответа')

  const target = ((requestedIndex % options.length) + options.length) % options.length
  const order = options.map((_, index) => index).filter(index => index !== correct)
  order.splice(target, 0, correct)

  return {
    ...question,
    options: order.map(index => options[index]),
    correct: target,
    ...(question.feedback ? { feedback: order.map(index => question.feedback![index]) } : {}),
  }
}
