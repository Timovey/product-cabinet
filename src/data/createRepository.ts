import { HttpOrderAdapter } from './HttpOrderAdapter'
import { MockOrderAdapter } from './MockOrderAdapter'
import type { OrderRepository } from './OrderRepository'

/** Mock adapter unless `VITE_API_BASE_URL` is set, then the HTTP adapter. */
function createOrderRepository(): OrderRepository {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

  if (apiBaseUrl) {
    return new HttpOrderAdapter(apiBaseUrl)
  }

  return new MockOrderAdapter(
    `${import.meta.env.BASE_URL}orders.json`,
    import.meta.env.BASE_URL,
  )
}

export { createOrderRepository }
