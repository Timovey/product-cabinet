const NEXT_STEP_RECEIVED =
  'Заявка принята. Сотрудники начнут подбор товаров. Сейчас от вас ничего не требуется.'
const NEXT_STEP_MATCHING =
  'Идёт подбор: часть позиций уже оценена. Можно скачать предварительный счёт, если он сформирован. Итог может измениться.'
const NEXT_STEP_MATCHING_CLARIFICATION =
  'Идёт подбор: по части позиций оставлены замечания. Счёт снят, итог может измениться.'
const NEXT_STEP_OFFER_READY_PAID =
  'Предложение готово, оплата получена. Ожидайте подготовку отгрузки.'
const NEXT_STEP_OFFER_READY_ALL =
  'Все позиции подобраны. Проверьте предложение и скачайте счёт.'
const NEXT_STEP_OFFER_READY_PARTIAL =
  'Предложение готово по найденным позициям. Ненайденные позиции в сумму и счёт не входят. Проверьте предложение и скачайте счёт.'
const NEXT_STEP_PAY_WITHOUT_DUE = 'Чтобы запустить отгрузку, оплатите счёт.'
const NEXT_STEP_SHIPPING = 'Оплата получена. Готовим отгрузку по срокам, указанным у позиций.'
const NEXT_STEP_COMPLETED = 'Заявка выполнена. Счёт можно скачать для учёта.'
const NEXT_STEP_CANCELLED_BUYER =
  'Заявка отменена: отказ покупателя. Предложение и счёт больше не действуют.'
const NEXT_STEP_CANCELLED_NOTHING_FOUND =
  'Заявка отменена: ни одна позиция не найдена. Предложение и счёт не формируются.'
const CANCELLED_FROM_FALLBACK = 'Отменена из статуса подбора'

export {
  CANCELLED_FROM_FALLBACK,
  NEXT_STEP_CANCELLED_BUYER,
  NEXT_STEP_CANCELLED_NOTHING_FOUND,
  NEXT_STEP_COMPLETED,
  NEXT_STEP_MATCHING,
  NEXT_STEP_MATCHING_CLARIFICATION,
  NEXT_STEP_OFFER_READY_ALL,
  NEXT_STEP_OFFER_READY_PAID,
  NEXT_STEP_OFFER_READY_PARTIAL,
  NEXT_STEP_PAY_WITHOUT_DUE,
  NEXT_STEP_RECEIVED,
  NEXT_STEP_SHIPPING,
}
