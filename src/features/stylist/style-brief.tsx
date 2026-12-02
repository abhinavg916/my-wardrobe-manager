import { useState } from 'react'
import type { ColourPalette, PaletteSlot, PaletteTone } from '#shared/wardrobe/colour-palettes.ts'
import {
  COLOUR_PALETTES,
  PALETTE_SLOTS,
  PALETTE_TONES,
  PALETTE_TONE_LABELS,
} from '#shared/wardrobe/colour-palettes.ts'
import type { ClothTip } from '#shared/wardrobe/style-brief.ts'
import { STYLE_BRIEF, clothTips } from '#shared/wardrobe/style-brief.ts'
import { Button } from '@/components/ui/button'
import { ChoiceChips } from '@/components/ui/choice'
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

const FIRST_PALETTES = 4

const slotLabels: Record<PaletteSlot, string> = {
  outerwear: 'Outerwear',
  upper: 'Upper',
  lower: 'Lower',
  footwear: 'Footwear',
}

function PaletteCard({ palette }: { palette: ColourPalette }) {
  return (
    <article className="flex flex-col gap-4">
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="text-[13px] font-medium tracking-[0.14em] uppercase">{palette.name}</h3>
        <span className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
          {palette.occasion}
        </span>
      </header>
      <div className="flex gap-4">
        <div aria-hidden className="flex w-14 shrink-0 flex-col gap-px border border-line bg-line">
          {PALETTE_SLOTS.map((slot) => (
            <span
              key={slot}
              className="h-11"
              style={{ backgroundColor: palette.colours[slot].hex }}
            />
          ))}
        </div>
        <dl className="flex min-w-0 flex-1 flex-col gap-px py-px">
          {PALETTE_SLOTS.map((slot) => {
            const colour = palette.colours[slot]
            return (
              <div key={slot} className="flex h-11 items-center gap-3">
                <div className="flex min-w-0 flex-1 flex-col">
                  <dt className="text-[10px] leading-4 tracking-[0.14em] text-fg-subtle uppercase">
                    {slotLabels[slot]}
                    <span className="text-fg-muted"> · {colour.brand}</span>
                  </dt>
                  <dd className="truncate text-xs leading-5">{colour.name}</dd>
                </div>
                <dd className="shrink-0 text-[11px] text-fg-muted uppercase tabular-nums select-all">
                  {colour.hex}
                </dd>
              </div>
            )
          })}
        </dl>
      </div>
      <p className="text-xs leading-5 text-fg-muted">{palette.why}</p>
    </article>
  )
}

const toneOptions = PALETTE_TONES.map((tone) => ({
  value: tone,
  label: PALETTE_TONE_LABELS[tone],
}))

function ColourPalettes() {
  const [tone, setTone] = useState<PaletteTone | null>(null)
  const [showAll, setShowAll] = useState(false)
  const matching = tone
    ? COLOUR_PALETTES.filter((palette) => palette.tones.includes(tone))
    : COLOUR_PALETTES
  const shown = tone || showAll ? matching : matching.slice(0, FIRST_PALETTES)
  return (
    <div className="flex flex-col gap-6 border-t border-line pt-6">
      <div className="flex flex-col gap-4">
        <span className="label-caps text-fg-muted">Colour combinations</span>
        <ChoiceChips
          aria-label="Colour"
          options={toneOptions}
          value={tone}
          onValueChange={setTone}
        />
      </div>
      <div className="grid grid-cols-4 gap-x-10 gap-y-12">
        {shown.map((palette) => (
          <PaletteCard key={palette.id} palette={palette} />
        ))}
      </div>
      {!tone && COLOUR_PALETTES.length > FIRST_PALETTES && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowAll((all) => !all)}>
            {showAll ? 'Fewer combinations' : `All ${COLOUR_PALETTES.length} combinations`}
          </Button>
        </div>
      )}
    </div>
  )
}

export function StyleBrief() {
  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-6 gap-8">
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
      <ColourPalettes />
    </div>
  )
}
