import { afterEach, describe, expect, it, vi } from 'vitest'
import { createOrderRepository } from './createRepository'
import { HttpOrderAdapter } from './HttpOrderAdapter'
import { MockOrderAdapter } from './MockOrderAdapter'

describe('createOrderRepository', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('uses the mock adapter when VITE_API_BASE_URL is empty', () => {
    vi.stubEnv('VITE_API_BASE_URL', '')
    expect(createOrderRepository()).toBeInstanceOf(MockOrderAdapter)
  })

  it('uses the HTTP adapter when VITE_API_BASE_URL is set', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test')
    expect(createOrderRepository()).toBeInstanceOf(HttpOrderAdapter)
  })
})
