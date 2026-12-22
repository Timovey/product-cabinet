import { z } from 'zod'
import { isIsoDate } from '../../domain/dates'
import {
  CANCEL_REASONS,
  LINEAR_PROCESSING_STATUSES,
  PAYMENT_STATUSES,
  PROCESSING_STATUSES,
} from '../../domain/status'
import { invoiceDtoSchema } from './invoice'
import { orderItemDtoSchema } from './item'
import { parseSchema } from './parseSchema'
import { payerDtoSchema } from './payer'

const processingStatusSchema = z.enum(PROCESSING_STATUSES)
const paymentStatusSchema = z.enum(PAYMENT_STATUSES)
const cancelReasonSchema = z.enum(CANCEL_REASONS)
const linearProcessingStatusSchema = z.enum(LINEAR_PROCESSING_STATUSES)
const isoDateSchema = z.string().refine(isIsoDate, {
  message: 'Дата должна быть в формате ГГГГ-ММ-ДД',
})

const statusHistoryEntryDtoSchema = z.object({
  status: processingStatusSchema,
  at: z.string().exactOptional(),
})

const orderDtoSharedSchema = {
  number: z.string(),
  paymentStatus: paymentStatusSchema,
  paymentDueAt: isoDateSchema.nullable().exactOptional(),
  cancelReason: cancelReasonSchema.nullable().exactOptional(),
  cancelledFrom: linearProcessingStatusSchema.nullable().exactOptional(),
  statusHistory: z.array(statusHistoryEntryDtoSchema).exactOptional(),
  payer: payerDtoSchema,
  invoice: invoiceDtoSchema.nullable(),
  items: z.array(orderItemDtoSchema),
}

function addIssue(ctx: z.RefinementCtx, path: (string | number)[], message: string): void {
  ctx.addIssue({
    code: 'custom',
    path,
    message,
  })
}

const orderDtoSchema = z
  .discriminatedUnion('processingStatus', [
    z.object({ ...orderDtoSharedSchema, processingStatus: z.literal('received') }),
    z.object({ ...orderDtoSharedSchema, processingStatus: z.literal('matching') }),
    z.object({ ...orderDtoSharedSchema, processingStatus: z.literal('offer_ready') }),
    z.object({ ...orderDtoSharedSchema, processingStatus: z.literal('shipping') }),
    z.object({ ...orderDtoSharedSchema, processingStatus: z.literal('completed') }),
    z.object({ ...orderDtoSharedSchema, processingStatus: z.literal('cancelled') }),
  ])
  .superRefine((dto, ctx) => {
    if (dto.processingStatus === 'cancelled') {
      if (dto.cancelReason == null) {
        addIssue(ctx, ['cancelReason'], 'Для отменённой заявки нужна причина отмены')
      }
      if (typeof dto.paymentDueAt === 'string') {
        addIssue(ctx, ['paymentDueAt'], 'У отменённой заявки не должно быть срока оплаты')
      }
      return
    }

    if (dto.cancelReason != null) {
      addIssue(ctx, ['cancelReason'], 'Причина отмены допустима только у отменённой заявки')
    }
    if (dto.cancelledFrom != null) {
      addIssue(ctx, ['cancelledFrom'], 'Исходный статус отмены допустим только у отменённой заявки')
    }

    if (dto.processingStatus === 'offer_ready' && dto.paymentStatus === 'unpaid') {
      if (typeof dto.paymentDueAt !== 'string') {
        addIssue(ctx, ['paymentDueAt'], 'Для неоплаченного готового предложения нужен срок оплаты')
      }
      return
    }

    if (typeof dto.paymentDueAt === 'string') {
      addIssue(
        ctx,
        ['paymentDueAt'],
        'Срок оплаты допустим только у неоплаченного готового предложения',
      )
    }
  })

type OrderDto = z.infer<typeof orderDtoSchema>
type StatusHistoryEntryDto = z.infer<typeof statusHistoryEntryDtoSchema>

function parseOrderDto(payload: unknown): OrderDto {
  return parseSchema(orderDtoSchema, payload, 'Некорректные данные заявки')
}

export {
  cancelReasonSchema,
  orderDtoSchema,
  parseOrderDto,
  paymentStatusSchema,
  processingStatusSchema,
  type OrderDto,
  type StatusHistoryEntryDto,
}
