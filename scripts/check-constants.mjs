import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const scanDirs = ['src/constants', 'src/ui', 'src/domain']
const vueScanDir = 'src'
const similarNameThreshold = 0.82
const similarValueThreshold = 0.88

function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...walk(path))
      continue
    }
    if (entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts')) {
      files.push(path)
    }
    if (entry.name.endsWith('.vue')) {
      files.push(path)
    }
  }

  return files
}

function readQuotedValue(source, start) {
  const quote = source[start]
  if (quote !== "'" && quote !== '"' && quote !== '`') {
    return null
  }

  let index = start + 1
  let value = ''

  while (index < source.length) {
    const current = source[index]
    if (current === '\\') {
      value += current + (source[index + 1] ?? '')
      index += 2
      continue
    }
    if (current === quote) {
      return { value, end: index + 1 }
    }
    value += current
    index += 1
  }

  return null
}

function skipWhitespace(source, index) {
  let nextIndex = index
  while (
    source[nextIndex] === ' ' ||
    source[nextIndex] === '\t' ||
    source[nextIndex] === '\n' ||
    source[nextIndex] === '\r'
  ) {
    nextIndex += 1
  }
  return nextIndex
}

function readIdentifier(source, start) {
  let index = start
  while (index < source.length && /\w/.test(source[index] ?? '')) {
    index += 1
  }
  if (index === start) return null
  return { name: source.slice(start, index), end: index }
}

function collectQuotedConstants(source, file) {
  const found = []
  const constPattern = /(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=\s*/g

  for (const match of source.matchAll(constPattern)) {
    const quoted = readQuotedValue(source, match.index + match[0].length)
    if (quoted) {
      found.push({
        name: match[1],
        value: quoted.value,
        file,
      })
    }
  }

  return found
}

function collectMapEntries(body, mapName, file) {
  const found = []
  let index = 0

  while (index < body.length) {
    index = skipWhitespace(body, index)
    const identifier = readIdentifier(body, index)
    if (!identifier) {
      index += 1
      continue
    }

    index = skipWhitespace(body, identifier.end)
    if (body[index] !== ':') {
      index = identifier.end
      continue
    }

    const quoted = readQuotedValue(body, skipWhitespace(body, index + 1))
    if (quoted) {
      found.push({
        name: `${mapName}.${identifier.name}`,
        value: quoted.value,
        file,
      })
      index = quoted.end
      continue
    }

    index = identifier.end
  }

  return found
}

function collectMapConstants(source, file) {
  const found = []
  const mapStartPattern = /(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=\s*\{/g

  for (const match of source.matchAll(mapStartPattern)) {
    const bodyStart = match.index + match[0].length
    const bodyEnd = source.indexOf('}', bodyStart)
    if (bodyEnd === -1) continue

    const afterBody = source.slice(bodyEnd + 1).trimStart()
    if (!afterBody.startsWith('as const')) continue

    found.push(...collectMapEntries(source.slice(bodyStart, bodyEnd), match[1], file))
  }

  return found
}

function collectVueTemplateTexts(source, file) {
  const found = []
  const templateMatch = source.match(/<template\b[^>]*>([\s\S]*?)<\/template>/i)
  if (!templateMatch) return found

  const template = templateMatch[1] ?? ''
  const textPattern = />([^<>{}]*[А-Яа-яЁё][^<>{}]*)</g
  let index = 0
  for (const match of template.matchAll(textPattern)) {
    const value = match[1].replace(/\s+/g, ' ').trim()
    if (!value) continue
    index += 1
    found.push({
      name: `${file}#TEMPLATE_${index}`,
      value,
      file,
    })
  }

  const attrPattern = /(?:title|label|aria-label|placeholder)=["']([^"']*[А-Яа-яЁё][^"']*)["']/g
  for (const match of template.matchAll(attrPattern)) {
    index += 1
    found.push({
      name: `${file}#TEMPLATE_ATTR_${index}`,
      value: match[1],
      file,
    })
  }

  return found
}

function collectConstants(filePath) {
  const source = readFileSync(filePath, 'utf8')
  const file = relative(root, filePath).replaceAll('\\', '/')
  if (filePath.endsWith('.vue')) {
    const scriptMatch = source.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i)
    const script = scriptMatch?.[1] ?? ''
    return [
      ...collectQuotedConstants(script, file),
      ...collectMapConstants(script, file),
      ...collectVueTemplateTexts(source, file),
    ]
  }

  return [...collectQuotedConstants(source, file), ...collectMapConstants(source, file)]
}

function normalizeName(name) {
  return name.replaceAll('_', '').replaceAll('.', '').toLowerCase()
}

function isUserFacingText(value) {
  return /[А-Яа-яЁё]/.test(value)
}

function normalizeValue(value) {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function levenshtein(left, right) {
  const rows = left.length + 1
  const cols = right.length + 1
  const matrix = Array.from({ length: rows }, () => Array(cols).fill(0))

  for (let i = 0; i < rows; i += 1) matrix[i][0] = i
  for (let j = 0; j < cols; j += 1) matrix[0][j] = j

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      )
    }
  }

  return matrix[left.length][right.length]
}

function similarity(left, right) {
  if (!left && !right) return 1
  const distance = levenshtein(left, right)
  return 1 - distance / Math.max(left.length, right.length)
}

const constants = [
  ...scanDirs
    .flatMap((dir) => walk(join(root, dir)))
    .filter((file) => file.endsWith('.ts'))
    .flatMap(collectConstants),
  ...walk(join(root, vueScanDir))
    .filter((file) => file.endsWith('.vue'))
    .flatMap(collectConstants),
]
const errors = []
const warnings = []

for (let i = 0; i < constants.length; i += 1) {
  for (let j = i + 1; j < constants.length; j += 1) {
    const left = constants[i]
    const right = constants[j]
    const sameFile = left.file === right.file
    const location = `${left.file} ${left.name} / ${right.file} ${right.name}`

    if (left.name === right.name) {
      errors.push(`Одинаковое имя константы: ${location}`)
      continue
    }

    if (left.value === right.value && isUserFacingText(left.value)) {
      errors.push(
        `Одинаковое значение «${left.value}»: ${location}. Оставьте одну константу и импортируйте её.`,
      )
      continue
    }

    const nameScore = similarity(normalizeName(left.name), normalizeName(right.name))
    const valueScore = similarity(normalizeValue(left.value), normalizeValue(right.value))
    const leftNorm = normalizeValue(left.value)
    const rightNorm = normalizeValue(right.value)
    const colonPair =
      left.value.replace(/:$/, '') === right.value.replace(/:$/, '') &&
      (left.value.endsWith(':') || right.value.endsWith(':'))
    const pluralPair =
      /(_ONE|_MANY|_FEW|_SINGULAR|_PLURAL)$/.test(left.name) &&
      /(_ONE|_MANY|_FEW|_SINGULAR|_PLURAL)$/.test(right.name)
    const actionPair =
      /(BUTTON|ACTION|TITLE|CONFIRM)/.test(left.name) &&
      /(BUTTON|ACTION|TITLE|CONFIRM)/.test(right.name) &&
      (leftNorm.includes(rightNorm) || rightNorm.includes(leftNorm))
    const statusVsProgress =
      (left.name.startsWith('ITEM_STATUS_LABELS.') &&
        right.name.startsWith('MATCHING_PROGRESS_')) ||
      (right.name.startsWith('ITEM_STATUS_LABELS.') && left.name.startsWith('MATCHING_PROGRESS_'))
    const loadErrorPair = left.name.endsWith('LOAD_ERROR') && right.name.endsWith('LOAD_ERROR')

    if (!sameFile && nameScore >= similarNameThreshold && !pluralPair && !actionPair) {
      warnings.push(
        `Похожие имена (${nameScore.toFixed(2)}): ${location}. Проверьте, не дублируют ли они одну сущность.`,
      )
    }

    if (
      isUserFacingText(left.value) &&
      isUserFacingText(right.value) &&
      valueScore >= similarValueThreshold &&
      normalizeValue(left.value).length >= 8 &&
      !colonPair &&
      !pluralPair &&
      !actionPair &&
      !statusVsProgress &&
      !loadErrorPair
    ) {
      warnings.push(
        `Похожие тексты (${valueScore.toFixed(2)}): ${location}. «${left.value}» и «${right.value}». Предложите объединить или явно развести смысл.`,
      )
    }
  }
}

if (warnings.length > 0) {
  console.log('Похожие константы:')
  for (const warning of warnings) console.log(`- ${warning}`)
}

if (errors.length > 0) {
  console.error('Дубли констант:')
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log(`Проверено констант: ${constants.length}. Дублей нет.`)
