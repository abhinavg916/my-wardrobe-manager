import type { Context, ErrorHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type * as z from 'zod'
import type { ApiErrorBody, ApiIssue } from '#shared/model/api.ts'
import { IntegrityError } from './db/integrity.ts'
import { formatPath } from './db/issues.ts'

export class ApiError extends Error {
  override name = 'ApiError'
  readonly status: ContentfulStatusCode
  readonly code?: ApiErrorBody['code']
  readonly issues?: ApiIssue[]
  constructor(
    status: ContentfulStatusCode,
    message: string,
    options: { code?: ApiErrorBody['code']; issues?: ApiIssue[] } = {},
  ) {
    super(message)
    this.status = status
    this.code = options.code
    this.issues = options.issues
  }
}

/** Validates request data. Throws a 400 ApiError listing every problem. */
export function validate<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ApiError(400, 'Invalid request body', {
      code: 'validation',
      issues: result.error.issues.map((i) => ({ path: formatPath(i.path), message: i.message })),
    })
  }
  return result.data
}

/** Reads the JSON body and validates it (see `validate`). */
export async function parseBody<S extends z.ZodType>(c: Context, schema: S): Promise<z.output<S>> {
  let body: unknown
  try {
    body = await c.req.json()
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON', { code: 'validation' })
  }
  return validate(schema, body)
}

/** Index of the entity with `id`, or a 404. */
export function indexOf(list: readonly { id: string }[], id: string, what: string): number {
  const index = list.findIndex((entry) => entry.id === id)
  if (index === -1) throw new ApiError(404, `No ${what} with id "${id}"`, { code: 'not_found' })
  return index
}

export function findOr404<T extends { id: string }>(
  list: readonly T[],
  id: string,
  what: string,
): T {
  return list[indexOf(list, id, what)]!
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof ApiError) {
    const body: ApiErrorBody = { error: err.message, code: err.code, issues: err.issues }
    return c.json(body, err.status)
  }
  if (err instanceof IntegrityError) {
    const body: ApiErrorBody = {
      error: err.issues[0]?.message ?? 'Invalid reference',
      code: 'reference',
      issues: err.issues.map((i) => ({ path: formatPath(i.path), message: i.message })),
    }
    return c.json(body, 400)
  }
  if (err instanceof HTTPException) return err.getResponse()
  console.error(err)
  return c.json({ error: 'Internal server error' } satisfies ApiErrorBody, 500)
}
