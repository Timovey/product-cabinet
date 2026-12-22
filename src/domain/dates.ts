const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const utc = new Date(Date.UTC(year, month - 1, day))

  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  )
}

function formatIsoDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) {
    throw new Error('Дата должна быть в формате ГГГГ-ММ-ДД')
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) {
    throw new Error('Дата должна быть в формате ГГГГ-ММ-ДД')
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const monthName = MONTHS_GENITIVE[month - 1]
  if (!monthName) {
    throw new Error('Дата должна быть в формате ГГГГ-ММ-ДД')
  }

  return `${day} ${monthName} ${year}`
}

export { formatIsoDate, isIsoDate }
