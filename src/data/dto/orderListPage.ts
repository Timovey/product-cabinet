import { z } from 'zod'
import { orderDtoSchema } from './order'
import { parseSchema } from './parseSchema'

const orderListPageDtoSchema = z.object({
  items: z.array(orderDtoSchema),
  total: z.int(),
  page: z.int(),
  pageSize: z.int(),
})

type OrderListPageDto = z.infer<typeof orderListPageDtoSchema>

function parseOrderListPageDto(payload: unknown): OrderListPageDto {
  return parseSchema(orderListPageDtoSchema, payload, 'Некорректный ответ списка заявок')
}

export { orderListPageDtoSchema, parseOrderListPageDto, type OrderListPageDto }
