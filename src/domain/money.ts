import { assertNever } from './assertNever'

declare const kopecksBrand: unique symbol

type Kopecks = number & { readonly [kopecksBrand]: true }

const rubFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const pieceRules = new Intl.PluralRules('ru-RU')

function isKopecks(value: unknown): value is Kopecks {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    Number.isSafeInteger(value) &&
    value >= 0
  )
}

function kopecks(value: number): Kopecks {
  if (!isKopecks(value)) {
    throw new Error('Сумма в копейках должна быть целым неотрицательным числом')
  }

  return value
}

/** Formats integer kopecks as a ruble amount for the cabinet. */
function formatRubFromKopecks(amount: Kopecks): string {
  return rubFormatter.format(amount / 100)
}

/** Sums line totals that already have a price. Unpriced items add nothing. */
function sumPricedItems(items: readonly { readonly lineTotalKopecks: Kopecks | null }[]): Kopecks {
  let sum = 0
  for (const item of items) {
    sum += item.lineTotalKopecks ?? 0
  }

  return kopecks(sum)
}

function pieceWord(rule: Intl.LDMLPluralRule): string {
  switch (rule) {
    case 'one':
      return 'штука'
    case 'few':
      return 'штуки'
    case 'many':
    case 'other':
    case 'zero':
    case 'two':
      return 'штук'
    default:
      return assertNever(rule)
  }
}

function formatQuantity(quantity: number, unit: string): string {
  if (unit !== 'шт.' && unit !== 'шт') {
    return `${quantity} ${unit}`
  }

  return `${quantity} ${pieceWord(pieceRules.select(quantity))}`
}

export { formatQuantity, formatRubFromKopecks, isKopecks, kopecks, sumPricedItems, type Kopecks }
