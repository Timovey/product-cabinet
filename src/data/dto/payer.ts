import { z } from 'zod'
import { parseSchema } from './parseSchema'

const payerDtoSchema = z.object({
  name: z.string(),
  inn: z.string(),
  kpp: z.string(),
  address: z.string(),
  email: z.string(),
  isFictional: z.boolean(),
  note: z.string(),
})

type PayerDto = z.infer<typeof payerDtoSchema>

function parsePayerDto(payload: unknown): PayerDto {
  return parseSchema(payerDtoSchema, payload, 'Некорректные реквизиты плательщика')
}

export { parsePayerDto, payerDtoSchema, type PayerDto }
