/**
 * Researches item requests with Claude Code, headless, one at a time.
 *
 * Each queued request runs `claude -p <prompt>` in an empty working directory with only the web
 * tools (WebSearch, WebFetch): `--restricted` removes the tools that run commands and ignores
 * user and project settings, `--permission-prompts none` denies anything that would ask, and
 * `--json-schema` makes the answer come back in the shape of shared/requests/research.ts. It
 * uses the Claude Code login on this machine, so it only works where Claude Code is installed.
 *
 * The photos Claude names are downloaded here (not by Claude) and go through the same pipeline
 * as uploads (saveImage: webp, 1200px + thumbnail); when it names none (retail sites often refuse
 * automated visits), the product page's own preview photo (og:image) is used. A request interrupted by a server restart is
 * queued again on the next start.
 *
 * Env: CLAUDE_BIN (default "claude"), RESEARCH_MODEL (optional model alias), RESEARCH=off to
 * never start research (useful for throwaway copies of the data).
 */
import type { ChildProcess } from 'node:child_process'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Category, ItemRequest, RequestSuggestion } from '#shared/model/schema.ts'
import { RequestSuggestionSchema } from '#shared/model/schema.ts'
import type { ResearchSuggestion } from '#shared/requests/research.ts'
import { cleanProductLink, readResearch, RESEARCH_JSON_SCHEMA } from '#shared/requests/research.ts'
import type { Store } from '../db/store.ts'
import { saveImage } from '../images.ts'

const TIMEOUT_MS = 25 * 60 * 1000
const IMAGE_TIMEOUT_MS = 20 * 1000
const MAX_IMAGES = 4
const MAX_IMAGE_BYTES = 15 * 1024 * 1024

export type ResearchRunner = {
  /** Starts the next queued request unless one is running. */
  kick: () => void
  /** Kills a running research (the request is queued again on the next start). */
  stop: () => void
  enabled: boolean
}

type ClaudeResult = {
  is_error?: boolean
  subtype?: string
  result?: string
  structured_output?: unknown
  total_cost_usd?: number
}

function runClaude(
  prompt: string,
  cwd: string,
  onChild: (child: ChildProcess | undefined) => void,
): Promise<ClaudeResult> {
  const bin = process.env.CLAUDE_BIN ?? 'claude'
  const model = process.env.RESEARCH_MODEL
  const args = [
    '-p',
    prompt,
    '--output-format',
    'json',
    '--json-schema',
    JSON.stringify(RESEARCH_JSON_SCHEMA),
    '--tools',
    'WebSearch,WebFetch',
    '--allowedTools',
    'WebSearch,WebFetch',
    '--restricted',
    '--strict-mcp-config',
    '--no-session-persistence',
    '--permission-prompts',
    'none',
    '--disable-slash-commands',
    ...(model ? ['--model', model] : []),
  ]
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    onChild(child)
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()))
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()))
    const timer = setTimeout(() => {
      child.kill('SIGTERM')
      reject(new Error('Research took longer than 25 minutes and was stopped.'))
    }, TIMEOUT_MS)
    child.on('error', (error) => {
      clearTimeout(timer)
      onChild(undefined)
      reject(
        new Error(
          (error as NodeJS.ErrnoException).code === 'ENOENT'
            ? `Claude Code isn't installed or isn't on the PATH ("${bin}").`
            : error.message,
        ),
      )
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      onChild(undefined)
      try {
        resolve(JSON.parse(stdout) as ClaudeResult)
      } catch {
        const detail = (stderr || stdout).trim().split('\n').slice(-3).join(' ')
        reject(new Error(`Claude Code stopped (exit ${code ?? 'signal'}). ${detail}`.trim()))
      }
    })
  })
}

async function downloadImage(url: string, imagesDir: string): Promise<string | undefined> {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined
  try {
    const response = await fetch(parsed, { signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS) })
    if (!response.ok) return undefined
    const type = response.headers.get('content-type') ?? ''
    if (type && !type.startsWith('image/')) return undefined
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.length < 2_000 || buffer.length > MAX_IMAGE_BYTES) return undefined
    return await saveImage(buffer, imagesDir)
  } catch {
    return undefined
  }
}

const OG_IMAGE = [
  /<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]*content=["']([^"']+)["']/i,
  /<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i,
]

/**
 * The photo a product page publishes for link previews (og:image), for when Claude couldn't
 * open the page itself. One plain GET of the public page, like a browser; it's the product's own
 * photo, so there's no risk of a stand-in.
 */
async function productPageImage(link: string): Promise<string | undefined> {
  try {
    const response = await fetch(link, { signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS) })
    if (!response.ok) return undefined
    const html = (await response.text()).slice(0, 500_000)
    const found = OG_IMAGE.map((pattern) => pattern.exec(html)?.[1]).find(Boolean)
    if (!found) return undefined
    return new URL(found.replaceAll('&amp;', '&'), link).toString()
  } catch {
    return undefined
  }
}

function categoryIdOf(name: string | undefined, categories: readonly Category[]) {
  if (!name) return undefined
  const wanted = name.trim().toLowerCase()
  return categories.find((category) => category.name.toLowerCase() === wanted)?.id
}

async function toSuggestion(
  found: ResearchSuggestion,
  request: ItemRequest,
  categories: readonly Category[],
  imagesDir: string,
): Promise<RequestSuggestion | undefined> {
  const link = cleanProductLink(found.link)
  const imageIds: string[] = []
  for (const url of found.imageUrls) {
    if (imageIds.length >= MAX_IMAGES) break
    const id = await downloadImage(url, imagesDir)
    if (id) imageIds.push(id)
  }
  if (imageIds.length === 0 && link) {
    const url = await productPageImage(link)
    const id = url ? await downloadImage(url, imagesDir) : undefined
    if (id) imageIds.push(id)
  }
  const parsed = RequestSuggestionSchema.safeParse({
    id: randomUUID(),
    name: found.name,
    productName: found.productName,
    brand: found.brand,
    retailer: found.retailer,
    link,
    articleNo: found.articleNo,
    price: found.price,
    categoryId: categoryIdOf(found.category, categories) ?? request.filters.categoryId,
    colors: found.colorFamily
      ? [{ family: found.colorFamily, name: found.colorName, hex: found.colorHex?.toLowerCase() }]
      : [],
    materials: found.materials.slice(0, 10),
    fit: found.fit,
    sleeve: found.sleeve,
    pattern: found.pattern,
    tier: found.tier,
    seasons: found.seasons,
    why: found.why,
    imageIds,
  })
  return parsed.success ? parsed.data : undefined
}

export function createResearchRunner(store: Store): ResearchRunner {
  const enabled = process.env.RESEARCH !== 'off'
  const workDir = join(tmpdir(), 'closetmate-research')
  let running = false
  let child: ChildProcess | undefined

  const setRequest = (id: string, change: (request: ItemRequest) => void) =>
    store.update((db) => {
      const request = db.requests.find((entry) => entry.id === id)
      if (request) change(request)
    })

  async function research(id: string) {
    const request = store.data.requests.find((entry) => entry.id === id)
    if (!request) return
    await setRequest(id, (entry) => {
      entry.status = 'researching'
      entry.startedAt = new Date().toISOString()
      entry.finishedAt = undefined
      entry.error = undefined
    })
    let cost = 0
    try {
      await mkdir(workDir, { recursive: true })
      const output = await runClaude(request.prompt, workDir, (process) => (child = process))
      cost = output.total_cost_usd ?? 0
      if (output.is_error || output.structured_output === undefined) {
        throw new Error(
          output.result?.trim() ||
            `Claude Code didn't return a result (${output.subtype ?? 'unknown'}).`,
        )
      }
      const result = readResearch(output.structured_output)
      const suggestions: RequestSuggestion[] = []
      for (const found of result.suggestions) {
        const suggestion = await toSuggestion(
          found,
          request,
          store.data.categories,
          store.imagesDir,
        )
        if (suggestion) suggestions.push(suggestion)
      }
      if (suggestions.length === 0 && !result.summary) throw new Error('No products were found.')
      await setRequest(id, (entry) => {
        // Keep what was already added to the wishlist; replace the rest.
        const kept = entry.suggestions.filter((suggestion) => suggestion.verdict === 'added')
        entry.suggestions = [...kept, ...suggestions]
        entry.summary = result.summary || undefined
        entry.costUsd = (entry.costUsd ?? 0) + cost
        entry.status = 'ready'
        entry.finishedAt = new Date().toISOString()
      })
    } catch (error) {
      await setRequest(id, (entry) => {
        entry.status = 'failed'
        if (cost > 0) entry.costUsd = (entry.costUsd ?? 0) + cost
        entry.error = (error instanceof Error ? error.message : String(error)).slice(0, 2000)
        entry.finishedAt = new Date().toISOString()
      })
    }
  }

  async function next() {
    if (!enabled || running) return
    const queued = store.data.requests.find((entry) => entry.status === 'queued')
    if (!queued) return
    running = true
    try {
      await research(queued.id)
    } finally {
      running = false
      void next()
    }
  }

  // A request that was researching when the server stopped starts again.
  const interrupted = store.data.requests.filter((entry) => entry.status === 'researching')
  if (interrupted.length > 0) {
    void store
      .update((db) => {
        for (const entry of db.requests) if (entry.status === 'researching') entry.status = 'queued'
      })
      .then(() => void next())
  }

  return {
    enabled,
    kick: () => void next(),
    stop: () => child?.kill('SIGTERM'),
  }
}
