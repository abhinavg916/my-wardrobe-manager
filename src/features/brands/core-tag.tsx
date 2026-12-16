import { Link } from '@tanstack/react-router'
import type { BrandCore } from '#shared/model/schema.ts'
import { BRAND_CORE_LABELS, BRAND_CORE_NOTES } from '#shared/brands/tiers.ts'
import { Tooltip } from '@/components/ui/tooltip'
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

export function CoreSwatch({ core, className }: { core: BrandCore; className?: string }) {
  return <span aria-hidden className={cn('size-2 shrink-0', SWATCHES[core], className)} />
}

export function CoreNote({ core }: { core: BrandCore }) {
  const note = BRAND_CORE_NOTES[core]
  return (
    <div className="flex flex-col gap-1 py-1">
      <span className="font-medium">{note.short}</span>
      <span>{note.keywords.join(', ')}</span>
    </div>
  )
}

export function CategoryLink({ core }: { core: BrandCore | undefined }) {
  if (!core) return null
  return (
    <Tooltip side="bottom" content={<CoreNote core={core} />}>
      <Link
        from="/brands/"
        to="/brands"
        replace
        search={(prev) => {
          const alone = prev.core?.length === 1 && prev.core[0] === core && !prev.segment?.length
          return { ...prev, view: undefined, core: alone ? undefined : [core], segment: undefined }
        }}
        className="inline-flex shrink-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <CoreSwatch core={core} />
        {BRAND_CORE_LABELS[core]}
      </Link>
    </Tooltip>
  )
}
