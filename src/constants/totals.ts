const TOTALS_TITLE = 'Итог и счёт'
const TOTALS_MATCHING_PREFIX = 'Подбор:'
const TOTALS_CANCELLED_CAPTION = 'Суммы нет: заявка отменена'
const TOTALS_PRELIMINARY_CAPTION = 'Предварительный итог по оценённым позициям'
const TOTALS_PARTIAL_CAPTION = 'Итог по найденным позициям'
const TOTALS_FULL_CAPTION = 'Итог по заявке'
const TOTALS_CANCELLED_NOTHING_FOUND =
  'Ни одна позиция не найдена. Заявка отменена, счёт не формируется.'
const TOTALS_PRELIMINARY_ALERT =
  'В сумму входят только позиции с ценой. Пока подбор не завершён, итог и счёт могут измениться. Позиции без предложения не считаются бесплатными.'
const TOTALS_PARTIAL_ALERT =
  'В сумму входят только найденные позиции. Ненайденные позиции не считаются бесплатными и в счёт не входят.'
const TOTALS_ALL_PRICED = 'Все позиции оценены. Сумма соответствует текущему предложению.'
const TOTALS_INVOICE_MISSING = 'Счёт ещё не сформирован'
const TOTALS_INVOICE_MISSING_HINT =
  'Документ появится, когда по заявке будут подобраны товары и рассчитаны цены.'
const TOTALS_INVOICE_WITHDRAWN = 'Счёт снят'
const TOTALS_INVOICE_WITHDRAWN_HINT =
  'Счёт отозван из-за замечания к позиции. Подбор продолжается.'
const TOTALS_INVOICE_CANCELLED = 'Счёт не сформирован'
const TOTALS_INVOICE_CANCELLED_HINT = 'По отменённой заявке документ не выпускается.'
const TOTALS_INVOICE_SCOPE_PRELIMINARY = 'по подобранным позициям. Итог предварительный.'
const TOTALS_INVOICE_SCOPE_PARTIAL =
  'по найденным позициям. Ненайденные позиции в счёт не входят.'
const TOTALS_INVOICE_SCOPE_ALL = 'по всем позициям заявки.'
const DOWNLOAD_INVOICE = 'Скачать счёт PDF'
const TOTALS_INVOICE_DOWNLOAD_ERROR = 'Не удалось скачать счёт'

export {
  DOWNLOAD_INVOICE,
  TOTALS_INVOICE_DOWNLOAD_ERROR,
  TOTALS_ALL_PRICED,
  TOTALS_CANCELLED_CAPTION,
  TOTALS_CANCELLED_NOTHING_FOUND,
  TOTALS_FULL_CAPTION,
  TOTALS_INVOICE_CANCELLED,
  TOTALS_INVOICE_CANCELLED_HINT,
  TOTALS_INVOICE_MISSING,
  TOTALS_INVOICE_MISSING_HINT,
  TOTALS_INVOICE_SCOPE_ALL,
  TOTALS_INVOICE_SCOPE_PARTIAL,
  TOTALS_INVOICE_SCOPE_PRELIMINARY,
  TOTALS_INVOICE_WITHDRAWN,
  TOTALS_INVOICE_WITHDRAWN_HINT,
  TOTALS_MATCHING_PREFIX,
  TOTALS_PARTIAL_ALERT,
  TOTALS_PARTIAL_CAPTION,
  TOTALS_PRELIMINARY_ALERT,
  TOTALS_PRELIMINARY_CAPTION,
  TOTALS_TITLE,
}
