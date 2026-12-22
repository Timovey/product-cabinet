import { z } from 'zod'
import { parseSchema } from './parseSchema'

const invoiceDtoSchema = z.object({
  number: z.string(),
  filename: z.string(),
  url: z.string(),
  isTraining: z.boolean(),
  note: z.string(),
})

type InvoiceDto = z.infer<typeof invoiceDtoSchema>

function parseInvoiceDto(payload: unknown): InvoiceDto {
  return parseSchema(invoiceDtoSchema, payload, 'Некорректные данные счёта')
}

export { invoiceDtoSchema, parseInvoiceDto, type InvoiceDto }
