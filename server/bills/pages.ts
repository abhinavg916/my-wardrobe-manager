/**
 * A bill's files, kept outside DATA_DIR. The upload and the page images Claude reads hold the
 * customer's name, phone and payment, and DATA_DIR is committed to a public repository, so they
 * live in the system's temporary folder (closetmate-bills/<bill id>/) and are removed once the
 * bill has been read, or when it's deleted. A failed bill keeps them for Try again.
 *
 * A bill can be a PDF or photos of it. PDFs become one JPEG per page through macOS's PDFKit
 * (render-pdf.swift, compiled on first use); photos are turned upright and scaled down with
 * sharp. Either way Claude gets page-1.jpg … page-n.jpg, at most MAX_PAGES.
 */
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import sharp from 'sharp'

const run = promisify(execFile)

export const MAX_PAGES = 10
export const MAX_BILL_FILES = 10
const MAX_SIDE = 2000
const ROOT = join(tmpdir(), 'closetmate-bills')

export class BillFileError extends Error {
  override name = 'BillFileError'
}

export const billDir = (id: string) => join(ROOT, id)
const uploadDir = (id: string) => join(billDir(id), 'upload')
/** The only folder Claude can read: the page images and nothing else. */
export const billPagesDir = (id: string) => join(billDir(id), 'pages')

const isPdf = (data: Buffer) => data.subarray(0, 5).toString('latin1') === '%PDF-'

/** Saves the uploaded files in order, after checking each is a PDF or an image. */
export async function saveBillUpload(id: string, files: readonly Buffer[]): Promise<void> {
  if (files.length === 0) throw new BillFileError('Choose the bill: a PDF or photos of it.')
  if (files.length > MAX_BILL_FILES) {
    throw new BillFileError(`A bill can have at most ${MAX_BILL_FILES} files.`)
  }
  const named: [string, Buffer][] = []
  for (const [index, data] of files.entries()) {
    if (isPdf(data)) {
      named.push([`${index + 1}.pdf`, data])
      continue
    }
    try {
      await sharp(data, { failOn: 'error' }).metadata()
    } catch {
      throw new BillFileError('A bill must be a PDF or a photo (JPEG, PNG, HEIC or WebP).')
    }
    named.push([`${index + 1}.img`, data])
  }
  await mkdir(uploadDir(id), { recursive: true })
  for (const [name, data] of named) await writeFile(join(uploadDir(id), name), data)
}

export async function hasBillUpload(id: string): Promise<boolean> {
  try {
    await access(uploadDir(id))
    return true
  } catch {
    return false
  }
}

let renderer: Promise<string> | undefined

/** The compiled PDF renderer, built once per version of its source. */
function pdfRenderer(): Promise<string> {
  renderer ??= (async () => {
    if (process.platform !== 'darwin') {
      throw new BillFileError('Reading a PDF needs macOS. Upload photos of the bill instead.')
    }
    const source = fileURLToPath(new URL('./render-pdf.swift', import.meta.url))
    const hash = createHash('sha256')
      .update(await readFile(source))
      .digest('hex')
      .slice(0, 12)
    const binary = join(ROOT, `.render-pdf-${hash}`)
    try {
      await access(binary)
      return binary
    } catch {
      await mkdir(ROOT, { recursive: true })
      try {
        await run('xcrun', ['swiftc', '-O', source, '-o', binary], { timeout: 180_000 })
      } catch {
        throw new BillFileError(
          'Reading a PDF needs the Xcode Command Line Tools (xcode-select --install). Photos of the bill work without them.',
        )
      }
      return binary
    }
  })().catch((error: unknown) => {
    renderer = undefined
    throw error
  })
  return renderer
}

async function renderPdf(file: string, out: string, first: number, limit: number) {
  try {
    const { stdout } = await run(
      await pdfRenderer(),
      [file, out, String(first), String(limit), String(MAX_SIDE)],
      { timeout: 120_000 },
    )
    return Number.parseInt(stdout.trim(), 10) || 0
  } catch (error) {
    if (error instanceof BillFileError) throw error
    throw new BillFileError("That PDF couldn't be opened. Is it password-protected?")
  }
}

/** Turns the saved upload into page-1.jpg … page-n.jpg and returns n. */
export async function renderBillPages(id: string): Promise<number> {
  const pages = billPagesDir(id)
  await rm(pages, { recursive: true, force: true })
  await mkdir(pages, { recursive: true })
  let files: string[]
  try {
    files = await readdir(uploadDir(id))
  } catch {
    throw new BillFileError(
      'The uploaded bill is gone (temporary files are cleared). Upload it again.',
    )
  }
  files.sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10))
  let count = 0
  for (const file of files) {
    if (count >= MAX_PAGES) break
    const path = join(uploadDir(id), file)
    if (extname(file) === '.pdf') {
      count += await renderPdf(path, pages, count + 1, MAX_PAGES - count)
      continue
    }
    await sharp(await readFile(path), { failOn: 'error' })
      .autoOrient()
      .flatten({ background: '#ffffff' })
      .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toFile(join(pages, `page-${count + 1}.jpg`))
    count++
  }
  if (count === 0) throw new BillFileError('The bill has no pages to read.')
  return count
}

export const removeBillFiles = (id: string) => rm(billDir(id), { recursive: true, force: true })

/** Removes the files of bills that no longer need them (deleted, or read already). */
export async function cleanupBillFiles(keep: ReadonlySet<string>): Promise<void> {
  let entries: string[]
  try {
    entries = await readdir(ROOT)
  } catch {
    return
  }
  await Promise.all(
    entries
      .filter((entry) => !entry.startsWith('.') && !keep.has(entry))
      .map((entry) => rm(join(ROOT, entry), { recursive: true, force: true })),
  )
}
