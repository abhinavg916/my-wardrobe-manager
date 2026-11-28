/** Helpers for server tests: a real store in a throwaway DATA_DIR, driven via app.request(). */
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ApiErrorBody } from '#shared/api.ts'
import type { Category, Db, ItemInput } from '#shared/schema.ts'
import { createApp } from './app.ts'
import { openStore } from './db/store.ts'

export const tempDir = () => mkdtemp(join(tmpdir(), 'wardrobe-test-'))

export async function readDbFile(dataDir: string): Promise<Db> {
  return JSON.parse(await readFile(join(dataDir, 'db.json'), 'utf8')) as Db
}

export async function createTestApp() {
  const dataDir = await tempDir()
  const { store } = await openStore(dataDir)
  const app = createApp(store)

  async function request<T = unknown>(method: string, path: string, body?: unknown) {
    const res = await app.request(path, {
      method,
      ...(body !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    })
    const text = await res.text()
    return { status: res.status, body: (text ? JSON.parse(text) : undefined) as T, res }
  }

  const api = {
    get: <T = unknown>(path: string) => request<T>('GET', path),
    post: <T = unknown>(path: string, body: unknown) => request<T>('POST', path, body),
    put: <T = unknown>(path: string, body: unknown) => request<T>('PUT', path, body),
    patch: <T = unknown>(path: string, body: unknown) => request<T>('PATCH', path, body),
    delete: <T = ApiErrorBody>(path: string) => request<T>('DELETE', path),
  }

  const category = (group: Category['group'] = 'tops') =>
    store.data.categories.find((c) => c.group === group)!

  /** A minimal valid item body, in the first "tops" category. */
  const itemBody = (overrides: Partial<ItemInput> = {}): ItemInput => ({
    name: 'Black tee',
    categoryId: category().id,
    ...overrides,
  })

  return {
    app,
    store,
    dataDir,
    api,
    category,
    itemBody,
    cleanup: () => rm(dataDir, { recursive: true, force: true }),
  }
}

export type TestApp = Awaited<ReturnType<typeof createTestApp>>
