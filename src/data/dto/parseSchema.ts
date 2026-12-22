import type { ZodType } from 'zod'

function parseSchema<T>(schema: ZodType<T>, payload: unknown, message: string): T {
  const result = schema.safeParse(payload)
  if (!result.success) {
    const error = new Error(message)
    error.cause = result.error.issues.map((issue) => ({
      path: issue.path,
      message: issue.message,
    }))
    throw error
  }

  return result.data
}

export { parseSchema }
