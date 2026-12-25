import { blendName, fabricOf } from '#shared/fabrics/read-fabric.ts'
import { TEXTILE_TRAITS } from '#shared/fabrics/taxonomy.ts'
import type { Item } from '#shared/model/schema.ts'
import { toast } from '@/components/ui/toast'
import { colorFamilyLabels, fitLabels } from './labels'
import type { ClosetData } from './closet-data'

function fabricWords(item: Item, data: ClosetData) {
  const fabric = fabricOf(item, data.lookups.categories.get(item.categoryId))
  if (!fabric) return item.materials.join(', ')
  const label = TEXTILE_TRAITS[fabric.textile].label
  return fabric.known ? `${label}, ${blendName(fabric)}` : label
}

export function pieceLine(item: Item, data: ClosetData, index: number) {
  const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
  const category = data.lookups.categories.get(item.categoryId)?.name ?? 'Piece'
  const product = [brand, item.productName ?? item.name].filter(Boolean).join(' – ')
  const article = item.articleNo ? ` (article no. ${item.articleNo})` : ''
  const colours = item.colors
    .map((color) => color.name ?? colorFamilyLabels[color.family])
    .join(' / ')
  const details = [
    colours && `colour: ${colours}`,
    item.fit && `${fitLabels[item.fit].toLowerCase()} fit`,
    fabricWords(item, data),
  ]
    .filter(Boolean)
    .join('; ')
  const line = `${index + 1}. ${category}: ${product}${article}${details ? ` — ${details}` : ''}`
  return item.link ? `${line}\n   Product page: ${item.link}` : line
}

export function productPagesNote(items: readonly Item[]) {
  return items.some((item) => item.link)
    ? 'Where a piece has a product page, open it and match that exact product: its colour, print, cut and details. If a page won’t open, go by the description.'
    : undefined
}

type PhotoPromptInput = {
  occasion: string
  items: readonly Item[]
  data: ClosetData
  place?: string
  setting?: string
  mood?: string
  styling?: string
}

export function photoPrompt({
  occasion,
  items,
  data,
  place,
  setting,
  mood,
  styling,
}: PhotoPromptInput) {
  const pagesNote = productPagesNote(items)
  const lines: (string | false | undefined)[] = [
    `Create a photorealistic, full-length fashion photo of a man wearing the outfit below${place ? ` in ${place}` : ''}.`,
    '',
    `Occasion: ${occasion}.`,
    setting && `Setting: ${setting}.`,
    mood && `Mood: ${mood}.`,
    '',
    'Outfit (show every piece exactly as described, true to its colour, fit and fabric):',
    ...items.map((item, index) => pieceLine(item, data, index)),
    pagesNote && '',
    pagesNote,
    styling && '',
    styling && `Styling: ${styling}`,
    '',
    'Style: editorial menswear photography in natural light, head-to-toe framing so the shoes are visible, no text, watermarks or extra logos.',
  ]
  return lines.filter((line): line is string => typeof line === 'string').join('\n')
}

export type CollagePanel = { heading: string; items: readonly Item[] }

export function collagePrompt(
  subject: string,
  panels: readonly CollagePanel[],
  data: ClosetData,
  caption = 'the day and occasion',
) {
  const lines = [
    `Create one image: a clean fashion lookbook collage of ${panels.length} ${panels.length === 1 ? 'outfit' : 'outfits'} for ${subject}.`,
    `Lay the panels out in a grid in the order below. In each panel, show the same man wearing the full outfit head to toe, with a small caption under it giving ${caption} exactly as written in the panel heading.`,
  ]
  panels.forEach(({ heading, items }, index) => {
    lines.push(
      '',
      `Panel ${index + 1} — ${heading}`,
      ...items.map((item, itemIndex) => pieceLine(item, data, itemIndex)),
    )
  })
  const pagesNote = productPagesNote(panels.flatMap((panel) => panel.items))
  if (pagesNote) lines.push('', pagesNote)
  lines.push(
    '',
    'Style: consistent model, lighting and neutral backdrop across all panels, editorial menswear photography in natural light, every piece true to its colour, fit and fabric, no watermarks or extra logos.',
  )
  return lines.join('\n')
}

export async function copyPrompt(prompt: string, title: string, description: string) {
  try {
    await navigator.clipboard.writeText(prompt)
    toast.success(title, { description })
  } catch {
    toast.error('Could not copy the prompt')
  }
}
