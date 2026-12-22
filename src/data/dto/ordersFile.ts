import { z } from 'zod'
import { orderDtoSchema } from './order'
import { parseSchema } from './parseSchema'

const ordersFileDtoSchema = z.object({
  orders: z.array(orderDtoSchema),
})

type OrdersFileDto = z.infer<typeof ordersFileDtoSchema>

function parseOrdersFileDto(payload: unknown): OrdersFileDto {
  return parseSchema(ordersFileDtoSchema, payload, 'Некорректный файл заявок')
}

export { ordersFileDtoSchema, parseOrdersFileDto, type OrdersFileDto }
