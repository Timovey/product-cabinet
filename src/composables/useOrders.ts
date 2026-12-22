import { inject, type InjectionKey } from 'vue'
import type { OrderRepository } from '../data/OrderRepository'

const orderRepositoryKey: InjectionKey<OrderRepository> = Symbol('orderRepository')

function useOrderRepository(): OrderRepository {
  const repository = inject(orderRepositoryKey)

  if (!repository) {
    throw new Error('OrderRepository не подключён')
  }

  return repository
}

export { orderRepositoryKey, useOrderRepository }
