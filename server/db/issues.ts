/** Turning validation problems into messages that point at the exact spot in db.json. */

export type Issue = { path: readonly PropertyKey[]; message: string }

/**
 * `["items", 3, "colors", 0, "hex"]` → `items[3].colors[0].hex`.
 * With `root`, entries of top-level collections get a label so you can find them in the file:
 * `items[3].status (item "Black - Built Different")`.
 */
export function formatPath(path: readonly PropertyKey[], root?: unknown): string {
  let out = ''
  for (const key of path) {
    out += typeof key === 'number' ? `[${key}]` : out ? `.${String(key)}` : String(key)
  }
  return (out || '(root)') + labelFor(path, root)
}

export function formatIssues(issues: readonly Issue[], root?: unknown, max = 25): string {
  const lines = issues.slice(0, max).map((i) => `  • ${formatPath(i.path, root)}: ${i.message}`)
  if (issues.length > max) lines.push(`  …and ${issues.length - max} more`)
  return lines.join('\n')
}

const SINGULAR: Record<string, string> = {
  categories: 'category',
  occasions: 'occasion',
  brands: 'brand',
  items: 'item',
  outfits: 'outfit',
  wearLogs: 'wear log',
}

function labelFor(path: readonly PropertyKey[], root: unknown): string {
  const [collection, index] = path
  if (typeof collection !== 'string' || typeof index !== 'number' || !isRecord(root)) return ''
  const list = root[collection]
  const entry = Array.isArray(list) ? (list[index] as unknown) : undefined
  if (!isRecord(entry)) return ''
  const label = [entry.name, entry.date, entry.id].find((v) => typeof v === 'string' && v)
  return typeof label === 'string'
    ? ` (${SINGULAR[collection] ?? 'entry'} ${JSON.stringify(label)})`
    : ''
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
