function assertNever(value: never, message = 'Необработанное значение'): never {
  throw new Error(`${message}: ${String(value)}`)
}

export { assertNever }
