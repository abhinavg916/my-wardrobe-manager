import type { ClothTip } from '#shared/wardrobe/style-brief.ts'
import { STYLE_BRIEF, clothTips } from '#shared/wardrobe/style-brief.ts'
import { Tooltip } from '@/components/ui/tooltip'
import { cx } from '@/lib/cx'

function TipList({
  label,
  tips,
  muted = false,
}: {
  label: string
  tips: readonly string[]
  muted?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">{label}</span>
      <ul
        className={cx(
          'flex flex-col gap-1.5 text-xs leading-5',
          muted ? 'text-fg-muted' : 'text-fg',
        )}
      >
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </div>
  )
}

function Cloths({
  label,
  tips,
  muted = false,
}: {
  label: string
  tips: readonly ClothTip[]
  muted?: boolean
}) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs leading-5">
      <span className="w-12 text-[10px] tracking-[0.14em] text-fg-subtle uppercase">{label}</span>
      {tips.map((tip) => (
        <Tooltip key={tip.textile} content={tip.text}>
          <span
            className={cx(
              'underline decoration-line decoration-dotted underline-offset-4',
              muted && 'text-fg-muted',
            )}
          >
            {tip.label}
          </span>
        </Tooltip>
      ))}
    </p>
  )
}

function ClothRow({ title, where }: { title: string; where: 'upper' | 'lower' }) {
  const { best, worst } = clothTips(where)
  return (
    <div className="flex flex-col gap-2">
      <span className="label-caps text-fg-muted">{title}</span>
      <Cloths label="Wear" tips={best} />
      <Cloths label="Skip" tips={worst} muted />
    </div>
  )
}

export function StyleBrief() {
  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-3 gap-x-12 gap-y-12">
        {STYLE_BRIEF.map((entry) => (
          <article key={entry.id} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="label-caps text-fg-muted">{entry.area}</span>
              <h3 className="text-[15px] leading-6">{entry.aim}</h3>
            </div>
            <TipList label="Wear" tips={entry.wear} />
            <TipList label="Skip" tips={entry.skip} muted />
          </article>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-8 border-t border-line pt-6">
        <ClothRow title="Cloth up top" where="upper" />
        <ClothRow title="Cloth below" where="lower" />
      </div>
    </div>
  )
}
