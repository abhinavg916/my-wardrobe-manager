/**
 * Researches item requests and reads bills with Claude Code, headless, one at a time (oldest
 * first across both).
 *
 * Each queued request runs `claude -p <prompt>` in an empty working directory with only the web
 * tools (WebSearch, WebFetch): `--restricted` removes the tools that run commands and ignores
 * user and project settings, `--permission-prompts none` denies anything that would ask, and
 * `--json-schema` makes the answer come back in the shape of shared/requests/research.ts. It
 * uses the Claude Code login on this machine, so it only works where Claude Code is installed.
 *
 * A bill runs the same way in its own pages folder (server/bills/pages.ts) with Read added, which
 * `--restricted` confines to that folder, so Claude sees the page images and nothing else. Its
 * answer has the shape of shared/bills/reading.ts; once read, the bill's files are removed.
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
import { minBy } from 'es-toolkit'
import { buildBillPrompt } from '#shared/bills/prompt.ts'
import type { BillAnswerLine } from '#shared/bills/reading.ts'
import { BILL_JSON_SCHEMA, readBillAnswer } from '#shared/bills/reading.ts'
import type {
  Bill,
  BillLine,
  Category,
  ItemRequest,
  RequestSuggestion,
} from '#shared/model/schema.ts'
import { BillLineSchema, RequestSuggestionSchema } from '#shared/model/schema.ts'
import type { ResearchSuggestion } from '#shared/requests/research.ts'
import { cleanProductLink, readResearch, RESEARCH_JSON_SCHEMA } from '#shared/requests/research.ts'
import { billPagesDir, cleanupBillFiles, removeBillFiles, renderBillPages } from '../bills/pages.ts'
import type { Store } from '../db/store.ts'
import { downloadImage, productPageImage } from '../product-page.ts'

const TIMEOUT_MS = 25 * 60 * 1000
const MAX_IMAGES = 4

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

type ClaudeJob = {
  prompt: string
  cwd: string
  schema: object
  /** Built-in tools, comma-separated; all of them are allowed without asking. */
  tools: string
}

function runClaude(
  { prompt, cwd, schema, tools }: ClaudeJob,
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
    JSON.stringify(schema),
    '--tools',
    tools,
    '--allowedTools',
    tools,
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

/** The category Claude named, ignoring case and a plural "s" ("T-shirt" finds "T-shirts"). */
function categoryIdOf(name: string | undefined, categories: readonly Category[]) {
  if (!name) return undefined
  const key = (value: string) => value.trim().toLowerCase().replace(/s$/, '')
  const wanted = key(name)
  return categories.find((category) => key(category.name) === wanted)?.id
}

/** Downloads the photos Claude named, or else the product page's own preview photo. */
async function photosFor(
  imageUrls: readonly string[],
  link: string | undefined,
  imagesDir: string,
): Promise<string[]> {
  const imageIds: string[] = []
  for (const url of imageUrls) {
    if (imageIds.length >= MAX_IMAGES) break
    const id = await downloadImage(url, imagesDir)
    if (id) imageIds.push(id)
  }
  if (imageIds.length === 0 && link) {
    const url = await productPageImage(link)
    const id = url ? await downloadImage(url, imagesDir) : undefined
    if (id) imageIds.push(id)
  }
  return imageIds
}

async function toSuggestion(
  found: ResearchSuggestion,
  request: ItemRequest,
  categories: readonly Category[],
  imagesDir: string,
): Promise<RequestSuggestion | undefined> {
  const link = cleanProductLink(found.link)
  const imageIds = await photosFor(found.imageUrls, link, imagesDir)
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

/** A bill's line as stored; a line the schema rejects keeps what it can (name, code, size). */
async function toBillLine(
  found: BillAnswerLine,
  categories: readonly Category[],
  imagesDir: string,
): Promise<BillLine | undefined> {
  const link = cleanProductLink(found.link)
  const imageIds = await photosFor(found.imageUrls, link, imagesDir)
  const line = {
    id: randomUUID(),
    name: found.name,
    productName: found.productName,
    brand: found.brand,
    articleNo: found.articleNo,
    size: found.size,
    quantity: found.quantity,
    price: found.price,
    link,
    categoryId: categoryIdOf(found.category, categories),
    colors: found.colorFamily
      ? [{ family: found.colorFamily, name: found.colorName, hex: found.colorHex?.toLowerCase() }]
      : [],
    materials: found.materials.slice(0, 10),
    fit: found.fit,
    sleeve: found.sleeve,
    pattern: found.pattern,
    tier: found.tier,
    seasons: found.seasons,
    note: found.note,
    imageIds,
  }
  const parsed = BillLineSchema.safeParse(line)
  if (parsed.success) return parsed.data
  const bare = BillLineSchema.safeParse({
    id: line.id,
    name: line.name,
    articleNo: line.articleNo,
    size: line.size,
    quantity: line.quantity,
    imageIds,
  })
  return bare.success ? bare.data : undefined
}

const working = (entry: { status: string }) =>
  entry.status === 'queued' || entry.status === 'researching'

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

  const setBill = (id: string, change: (bill: Bill) => void) =>
    store.update((db) => {
      const bill = db.bills.find((entry) => entry.id === id)
      if (bill) change(bill)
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
      const output = await runClaude(
        {
          prompt: request.prompt,
          cwd: workDir,
          schema: RESEARCH_JSON_SCHEMA,
          tools: 'WebSearch,WebFetch',
        },
        (process) => (child = process),
      )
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

  async function readBill(id: string) {
    if (!store.data.bills.some((entry) => entry.id === id)) return
    await setBill(id, (entry) => {
      entry.status = 'researching'
      entry.startedAt = new Date().toISOString()
      entry.finishedAt = undefined
      entry.error = undefined
    })
    let cost = 0
    try {
      const pages = await renderBillPages(id)
      const prompt = buildBillPrompt({
        categories: store.data.categories,
        brands: store.data.brands,
        pages,
      })
      await setBill(id, (entry) => (entry.prompt = prompt))
      const output = await runClaude(
        {
          prompt,
          cwd: billPagesDir(id),
          schema: BILL_JSON_SCHEMA,
          tools: 'Read,WebSearch,WebFetch',
        },
        (process) => (child = process),
      )
      cost = output.total_cost_usd ?? 0
      if (output.is_error || output.structured_output === undefined) {
        throw new Error(
          output.result?.trim() ||
            `Claude Code didn't return a result (${output.subtype ?? 'unknown'}).`,
        )
      }
      const answer = readBillAnswer(output.structured_output)
      const lines: BillLine[] = []
      for (const found of answer.lines) {
        const line = await toBillLine(found, store.data.categories, store.imagesDir)
        if (line) lines.push(line)
      }
      if (lines.length === 0) throw new Error('No clothes were found on the bill.')
      await setBill(id, (entry) => {
        entry.lines = lines
        entry.store = answer.store
        entry.purchasedAt = answer.purchasedAt
        entry.summary = answer.summary || undefined
        entry.costUsd = (entry.costUsd ?? 0) + cost
        entry.status = 'ready'
        entry.finishedAt = new Date().toISOString()
      })
      await removeBillFiles(id)
    } catch (error) {
      await setBill(id, (entry) => {
        entry.status = 'failed'
        if (cost > 0) entry.costUsd = (entry.costUsd ?? 0) + cost
        entry.error = (error instanceof Error ? error.message : String(error)).slice(0, 2000)
        entry.finishedAt = new Date().toISOString()
      })
    }
  }

  async function next() {
    if (!enabled || running) return
    const queued = minBy(
      [
        ...store.data.requests
          .filter((entry) => entry.status === 'queued')
          .map((entry) => ({ kind: 'request' as const, id: entry.id, at: entry.createdAt })),
        ...store.data.bills
          .filter((entry) => entry.status === 'queued')
          .map((entry) => ({ kind: 'bill' as const, id: entry.id, at: entry.createdAt })),
      ],
      (entry) => Date.parse(entry.at),
    )
    if (!queued) return
    running = true
    try {
      await (queued.kind === 'bill' ? readBill(queued.id) : research(queued.id))
    } finally {
      running = false
      void next()
    }
  }

  // Bills that are read or deleted don't need their files any more.
  void cleanupBillFiles(
    new Set(
      store.data.bills
        .filter((entry) => working(entry) || entry.status === 'failed')
        .map((entry) => entry.id),
    ),
  )

  // A request or bill that was being worked on when the server stopped starts again.
  const interrupted = [...store.data.requests, ...store.data.bills].some(
    (entry) => entry.status === 'researching',
  )
  if (interrupted) {
    void store
      .update((db) => {
        for (const entry of [...db.requests, ...db.bills]) {
          if (entry.status === 'researching') entry.status = 'queued'
        }
      })
      .then(() => void next())
  } else {
    void next()
  }

  return {
    enabled,
    kick: () => void next(),
    stop: () => child?.kill('SIGTERM'),
  }
}
