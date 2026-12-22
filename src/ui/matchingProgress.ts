import { assertNever } from '../domain/assertNever'
import {
  MATCHING_PROGRESS_CLARIFICATION,
  MATCHING_PROGRESS_OF,
  MATCHING_PROGRESS_UNAVAILABLE_FEW,
  MATCHING_PROGRESS_UNAVAILABLE_MANY,
  MATCHING_PROGRESS_UNAVAILABLE_ONE,
} from '../constants/progress'

const unavailableRules = new Intl.PluralRules('ru-RU')

function unavailableProgressWord(count: number): string {
  const rule = unavailableRules.select(count)
  switch (rule) {
    case 'one':
      return MATCHING_PROGRESS_UNAVAILABLE_ONE
    case 'few':
      return MATCHING_PROGRESS_UNAVAILABLE_FEW
    case 'many':
    case 'other':
    case 'zero':
    case 'two':
      return MATCHING_PROGRESS_UNAVAILABLE_MANY
    default:
      return assertNever(rule)
  }
}

function formatMatchingProgress(input: {
  matched: number
  total: number
  unavailable: number
  clarification?: number
}): string {
  const clarification = input.clarification ?? 0
  const parts = [`${input.matched} ${MATCHING_PROGRESS_OF} ${input.total}`]
  if (input.unavailable > 0) {
    parts.push(`${input.unavailable} ${unavailableProgressWord(input.unavailable)}`)
  }
  if (clarification > 0) {
    parts.push(`${clarification} ${MATCHING_PROGRESS_CLARIFICATION}`)
  }
  return parts.join(', ')
}

export { formatMatchingProgress }
