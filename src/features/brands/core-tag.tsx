import type { BrandCore } from '#shared/model/schema.ts'
import { BRAND_CORE_LABELS } from '#shared/brands/tiers.ts'
import { cn } from '@/lib/utils'

const SWATCHES: Record<BrandCore, string> = {
  formal: 'bg-core-formal',
  ethnic: 'bg-core-ethnic',
  footwear: 'bg-core-footwear',
  casual: 'bg-core-casual',
  street: 'bg-core-street',
  active: 'bg-core-active',
  smart: 'bg-core-smart',
  basics: 'bg-core-basics',
  accessories: 'border border-muted-foreground',
}

const EDGES: Record<BrandCore, string> = {
  formal: 'border-l-core-formal',
  ethnic: 'border-l-core-ethnic',
  footwear: 'border-l-core-footwear',
  casual: 'border-l-core-casual',
  street: 'border-l-core-street',
  active: 'border-l-core-active',
  smart: 'border-l-core-smart',
  basics: 'border-l-core-basics',
  accessories: 'border-l-muted-foreground',
}

export const coreEdge = (core: BrandCore | undefined) => (core ? EDGES[core] : undefined)

export function CoreSwatch({ core, className }: { core: BrandCore; className?: string }) {
  return <span aria-hidden className={cn('size-2 shrink-0', SWATCHES[core], className)} />
}

export function CoreTag({ core }: { core: BrandCore | undefined }) {
  if (!core) return null
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground">
      <CoreSwatch core={core} />
      {BRAND_CORE_LABELS[core]}
    </span>
  )
}
