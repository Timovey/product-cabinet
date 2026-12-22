import { z } from 'zod'
import { ITEM_STATUSES } from '../../domain/status'
import type { UnpricedItemStatus } from '../../domain/types'
import { parseSchema } from './parseSchema'

const itemMatchStatusSchema = z.enum(ITEM_STATUSES)

const orderItemBaseSchema = {
  id: z.int(),
  clientName: z.string(),
  supplierName: z.string().nullable(),
  supplierSku: z.string().nullable(),
  quantity: z.int().positive(),
  unit: z.string(),
  shippingEta: z.string().nullable(),
}

const matchedOrderItemDtoSchema = z
  .object({
    ...orderItemBaseSchema,
    status: z.literal('matched'),
    unitPriceKopecks: z.int().nonnegative(),
    lineTotalKopecks: z.int().nonnegative(),
  })
  .superRefine((item, ctx) => {
    if (item.lineTotalKopecks !== item.quantity * item.unitPriceKopecks) {
      ctx.addIssue({
        code: 'custom',
        path: ['lineTotalKopecks'],
        message: 'Сумма строки должна равняться количеству, умноженному на цену',
      })
    }
  })

function unpricedOrderItemDtoSchema(status: UnpricedItemStatus) {
  return z.object({
    ...orderItemBaseSchema,
    status: z.literal(status),
    unitPriceKopecks: z.null(),
    lineTotalKopecks: z.null(),
  })
}

const orderItemDtoSchema = z.discriminatedUnion('status', [
  matchedOrderItemDtoSchema,
  unpricedOrderItemDtoSchema('awaiting'),
  unpricedOrderItemDtoSchema('pending'),
  unpricedOrderItemDtoSchema('unavailable'),
  unpricedOrderItemDtoSchema('clarification'),
])

type OrderItemDto = z.infer<typeof orderItemDtoSchema>

function parseOrderItemDto(payload: unknown): OrderItemDto {
  return parseSchema(orderItemDtoSchema, payload, 'Некорректные данные позиции заявки')
}

export { itemMatchStatusSchema, orderItemDtoSchema, parseOrderItemDto, type OrderItemDto }
