import type { ApiErrorBody, UploadImageResponse } from '#shared/model/api.ts'
import type { Bill } from '#shared/model/schema.ts'
import { readOnly } from '@/lib/read-only'

export class ApiRequestError extends Error {
  readonly status: number
  readonly body?: ApiErrorBody

  constructor(status: number, body?: ApiErrorBody) {
    super(body?.error ?? `Request failed (${status})`)
    this.name = 'ApiRequestError'
    this.status = status
    this.body = body
  }
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

const readOnlyError: ApiErrorBody = {
  error: 'This is a read-only copy. Make changes in Closetmate on your laptop.',
}

async function readSnapshot<T>(method: string, path: string): Promise<T> {
  if (method !== 'GET') throw new ApiRequestError(403, readOnlyError)
  let response: Response
  try {
    response = await fetch(`${import.meta.env.BASE_URL}api${path}.json`)
  } catch {
    throw new ApiRequestError(0, { error: 'Could not load the closet data.' })
  }
  if (!response.ok) throw new ApiRequestError(response.status, { error: `Could not load ${path}` })
  return (await response.json()) as T
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (readOnly) return readSnapshot<T>(method, path)
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive: method === 'DELETE',
    })
  } catch {
    throw new ApiRequestError(0, { error: 'Could not reach the Closetmate server. Is it running?' })
  }
  const data = await readBody(response)
  if (!response.ok) throw new ApiRequestError(response.status, data as ApiErrorBody | undefined)
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<undefined>('DELETE', path),
}

export async function uploadImage(file: File, kind?: 'logo'): Promise<string> {
  if (readOnly) throw new ApiRequestError(403, readOnlyError)
  const form = new FormData()
  form.append('file', file)
  if (kind) form.append('kind', kind)
  let response: Response
  try {
    response = await fetch('/api/images', { method: 'POST', body: form })
  } catch {
    throw new ApiRequestError(0, { error: 'Could not reach the Closetmate server. Is it running?' })
  }
  const data = await readBody(response)
  if (!response.ok) throw new ApiRequestError(response.status, data as ApiErrorBody | undefined)
  return (data as UploadImageResponse).id
}

export async function uploadBill(files: readonly File[]): Promise<Bill> {
  if (readOnly) throw new ApiRequestError(403, readOnlyError)
  const form = new FormData()
  for (const file of files) form.append('file', file)
  let response: Response
  try {
    response = await fetch('/api/bills', { method: 'POST', body: form })
  } catch {
    throw new ApiRequestError(0, { error: 'Could not reach the Closetmate server. Is it running?' })
  }
  const data = await readBody(response)
  if (!response.ok) throw new ApiRequestError(response.status, data as ApiErrorBody | undefined)
  return data as Bill
}

export const imageUrl = (id: string) => `${import.meta.env.BASE_URL}images/${id}.webp`
export const thumbnailUrl = (id: string) => `${import.meta.env.BASE_URL}images/${id}-thumb.webp`

export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    const issue = error.body?.issues?.[0]
    return issue && error.body?.code === 'validation'
      ? `${error.message}: ${issue.path} ${issue.message}`
      : error.message
  }
  return error instanceof Error ? error.message : 'Something went wrong'
}
