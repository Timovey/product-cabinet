import { z } from 'zod'
import { orderDtoSchema } from './order'
import { parseSchema } from './parseSchema'

const orderStatsDtoSchema = z.object({
  inProgress: z.int(),
  waitingPayment: z.int(),
  unpaidReadyOffer: orderDtoSchema.nullable(),
})

type OrderStatsDto = z.infer<typeof orderStatsDtoSchema>

function parseOrderStatsDto(payload: unknown): OrderStatsDto {
  return parseSchema(orderStatsDtoSchema, payload, 'Некорректный ответ статистики заявок')
}

export { orderStatsDtoSchema, parseOrderStatsDto, type OrderStatsDto }
