function orderNumberTitle(number: string): string {
  return `Заявка №${number}`
}

function payUntilChip(dateLabel: string): string {
  return `Оплатить до ${dateLabel}`
}

function payUntilAlert(dateLabel: string): string {
  return `Оплатите счёт до ${dateLabel}. Если оплата не поступит в этот срок, цены могут измениться.`
}

function invoiceTitle(number: string): string {
  return `Счёт ${number}`
}

function invoiceDownloadHint(orderNumber: string, scopeCopy: string): string {
  return `Скачивается учебный PDF счёта заявки ${orderNumber} ${scopeCopy}`
}

function cancelReasonLine(reasonLabel: string): string {
  return `Причина: ${reasonLabel}.`
}

export {
  cancelReasonLine,
  invoiceDownloadHint,
  invoiceTitle,
  orderNumberTitle,
  payUntilAlert,
  payUntilChip,
}
