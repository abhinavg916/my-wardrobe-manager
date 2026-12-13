/**
 * The brand label guide: what each brand's labels, tabs, sub-lines and fabric programmes mean,
 * and which of them mark a better-made piece (product/brand-label-guide.md).
 *
 * The guides are research, not the owner's data, so they live in code like the laundry products:
 * typed, reviewed in git, every claim with the page it came from and the day it was checked. The
 * readable field guides behind them are in product/brand-labels/. A piece's line is read off its
 * product name, name and tags (`lineOf`), never stored; a "Line" attribute naming the line pins it
 * when the guess is wrong, like the "Fabric" attribute does for the cloth.
 */
import type { Brand, Item } from '../model/schema.ts'
import { LABEL_GUIDES } from './label-guides.ts'

export const LINE_KINDS = [
  'quality',
  'fabric',
  'category',
  'heritage',
  'collaboration',
  'marketing',
] as const
export type LineKind = (typeof LINE_KINDS)[number]

export const LINE_KIND_LABELS: Record<LineKind, string> = {
  quality: 'Quality step',
  fabric: 'Fabric',
  category: 'Category',
  heritage: 'Heritage',
  collaboration: 'Collaboration',
  marketing: 'Marketing',
}

/** How far a claim can be trusted: the brand's own material, a reading of the evidence, or hearsay. */
export type Confidence = 'verified' | 'interpretation' | 'community'

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  verified: 'Verified',
  interpretation: 'Interpretation',
  community: 'Community',
}

/** Whether a line is worth paying for over the brand's main line, for the owner's style. */
export type Worth = 'yes' | 'sometimes' | 'no'

export const WORTH_LABELS: Record<Worth, string> = {
  yes: 'Yes',
  sometimes: 'Sometimes',
  no: 'No',
}

/** A page a claim rests on; `checked` is the day it was opened (YYYY-MM-DD). */
export type LabelSource = { label: string; url: string; checked: string }

export type BrandLine = {
  name: string
  kind: LineKind
  /** How to recognise it on the garment, its tags or the product page. */
  spot: string
  /** What it says about the piece and how it differs from the main line. */
  means: string
  worthIt: Worth
  inIndia: boolean
  confidence: Confidence
  sources: readonly LabelSource[]
  /** Finds the line in a product name as the brand writes it; absent when names don't carry it. */
  match?: RegExp
}

/** Something the garment or its codes reveal (an article number's parts, a care-label code). */
export type HiddenDetail = {
  what: string
  means: string
  confidence: Confidence
  sources: readonly LabelSource[]
}

export type BrandGuide = {
  /** Matched to the brand by name, ignoring case. */
  brand: string
  /** Whether the brand documents its lines: fully, in part, or not at all. */
  system: 'documented' | 'partial' | 'none'
  summary: string
  /** Strongest first: the lines most useful when buying for the owner. */
  lines: readonly BrandLine[]
  /** What to check on any piece of the brand. */
  checks: readonly string[]
  hidden: readonly HiddenDetail[]
}

const byName = new Map(LABEL_GUIDES.map((guide) => [guide.brand.toLowerCase(), guide]))

export function guideFor(brand: Pick<Brand, 'name'> | undefined): BrandGuide | undefined {
  return brand ? byName.get(brand.name.toLowerCase()) : undefined
}

/**
 * The lines worth paying for because they make a better piece (a quality step or a better fabric
 * programme, not a fit, a collaboration or a label) and sold in India: what the brand's hover card
 * names.
 */
export function worthPayingFor(guide: BrandGuide | undefined): readonly BrandLine[] {
  return (
    guide?.lines.filter(
      (line) =>
        line.worthIt === 'yes' &&
        line.inIndia &&
        (line.kind === 'quality' || line.kind === 'fabric'),
    ) ?? []
  )
}

/**
 * The line a piece belongs to: the one its "Line" attribute names, otherwise the first (strongest)
 * whose pattern its product name, name or tags carry.
 */
export function lineOf(
  item: Pick<Item, 'name' | 'productName' | 'tags' | 'attributes'>,
  brand: Pick<Brand, 'name'> | undefined,
): BrandLine | undefined {
  const guide = guideFor(brand)
  if (!guide) return undefined
  const pinned = Object.entries(item.attributes).find(([key]) => key.toLowerCase() === 'line')?.[1]
  if (pinned) {
    const wanted = pinned.trim().toLowerCase()
    return guide.lines.find((line) => line.name.toLowerCase() === wanted)
  }
  const text = [item.productName, item.name, ...item.tags].filter(Boolean).join(' · ')
  return guide.lines.find((line) => line.match?.test(text))
}
