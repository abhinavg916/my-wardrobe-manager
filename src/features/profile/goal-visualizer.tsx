import { useState } from 'react'
import type { Control, UseFormSetValue } from 'react-hook-form'
import { Controller, useWatch } from 'react-hook-form'
import type * as z from 'zod'
import type { BodyStats, ProfileSchema } from '#shared/model/schema.ts'
import { proportions } from '#shared/profile/proportions.ts'
import { sizesForBody, waistLabel } from '#shared/profile/sizes.ts'
import { profileLookup } from '#shared/stylist/context.ts'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/choice'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { cx } from '@/lib/cx'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '@/common/closet-data'
import type { FigureOutfit } from './body-figure'
import { BodyFigure, withTypical } from './body-figure'

type ProfileValues = z.input<typeof ProfileSchema>
type Slot = 'top' | 'layer' | 'bottom' | 'shoes'

const SLIDERS: readonly {
  key: keyof BodyStats
  label: string
  min: number
  max: number
  step: number
  unit: string
}[] = [
  { key: 'shoulderIn', label: 'Shoulder width', min: 14, max: 24, step: 0.25, unit: 'in' },
  { key: 'shouldersAroundIn', label: 'Shoulders around', min: 38, max: 60, step: 0.5, unit: 'in' },
  { key: 'chestIn', label: 'Chest', min: 32, max: 54, step: 0.5, unit: 'in' },
  { key: 'waistIn', label: 'Waist, navel', min: 26, max: 48, step: 0.5, unit: 'in' },
  { key: 'hipsIn', label: 'Hips', min: 32, max: 50, step: 0.5, unit: 'in' },
  { key: 'neckIn', label: 'Neck', min: 12, max: 20, step: 0.25, unit: 'in' },
  { key: 'armIn', label: 'Upper arm, flexed', min: 10, max: 20, step: 0.25, unit: 'in' },
  { key: 'thighIn', label: 'Thigh', min: 17, max: 30, step: 0.25, unit: 'in' },
  { key: 'calfIn', label: 'Calf', min: 11, max: 20, step: 0.25, unit: 'in' },
  { key: 'bodyFatPct', label: 'Body fat', min: 6, max: 40, step: 0.5, unit: '%' },
  { key: 'weightKg', label: 'Weight', min: 50, max: 130, step: 0.5, unit: 'kg' },
]

const SLOT_LABELS: Record<Slot, string> = {
  top: 'Top',
  layer: 'Layer',
  bottom: 'Bottoms',
  shoes: 'Shoes',
}

const defined = (body: BodyStats | undefined): BodyStats =>
  Object.fromEntries(Object.entries(body ?? {}).filter(([, value]) => value !== undefined))

function describeSizes(sizes: ReturnType<typeof sizesForBody>) {
  return [
    sizes.top && `tops ${sizes.top}`,
    sizes.waistIn && `trousers ${waistLabel(sizes.waistIn)}`,
    sizes.inseamIn && `inseam ${sizes.inseamIn} in`,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function GoalVisualizer({
  control,
  setValue,
  data,
}: {
  control: Control<ProfileValues>
  setValue: UseFormSetValue<ProfileValues>
  data: ClosetData
}) {
  const body = defined(useWatch({ control, name: 'body' }))
  const goalOnly = defined(useWatch({ control, name: 'goalBody' }))
  const sizes = useWatch({ control, name: 'sizes' })
  const garmentFit = useWatch({ control, name: 'garmentFit' })
  const goal: BodyStats = { ...body, ...goalOnly }
  const typical = withTypical(body)
  const fallback: BodyStats = {
    ...typical,
    weightKg: body.weightKg ?? 75,
    shouldersAroundIn: body.shouldersAroundIn ?? Math.round(typical.chestIn * 1.18 * 2) / 2,
  }
  const [dressed, setDressed] = useState(false)
  const [picked, setPicked] = useState<Partial<Record<Slot, string>>>({})

  const profileOf = profileLookup(data.categories)
  const pieces = data.items.filter((item) => item.status !== 'retired').map(profileOf)
  const optionsFor = (slot: Slot): Option[] =>
    pieces
      .filter((piece) =>
        slot === 'layer' ? piece.slot === 'layer' || piece.noun === 'shirt' : piece.slot === slot,
      )
      .map((piece) => ({
        value: piece.item.id,
        label: piece.item.status === 'wishlist' ? `${piece.item.name} (wishlist)` : piece.item.name,
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  const pieceOf = (id: string | undefined) => pieces.find((piece) => piece.item.id === id)
  const outfit: FigureOutfit | undefined = dressed
    ? {
        top: pieceOf(picked.top),
        layer: pieceOf(picked.layer),
        bottom: pieceOf(picked.bottom),
        shoes: pieceOf(picked.shoes),
      }
    : undefined

  const fromOutfit = (outfitId: string | null) => {
    const saved = data.outfits.find((entry) => entry.id === outfitId)
    if (!saved) return
    const next: Partial<Record<Slot, string>> = {}
    const ids = saved.itemIds.map(pieceOf).filter((piece) => piece !== undefined)
    const tops = ids.filter((piece) => piece.slot === 'top')
    const layer =
      ids.find((piece) => piece.slot === 'layer') ??
      (tops.length > 1 ? tops.find((piece) => piece.noun === 'shirt') : undefined)
    next.top = tops.find((piece) => piece !== layer)?.item.id
    next.layer = layer?.item.id
    next.bottom = ids.find((piece) => piece.slot === 'bottom')?.item.id
    next.shoes = ids.find((piece) => piece.slot === 'shoes')?.item.id
    setPicked(next)
    setDressed(true)
  }

  const nowList = proportions(body)
  const targetList = proportions(goal)
  const nowByKey = new Map(nowList.map((entry) => [entry.key, entry]))
  const targetByKey = new Map(targetList.map((entry) => [entry.key, entry]))
  const rows = [...new Set([...targetList, ...nowList].map((entry) => entry.key))].flatMap(
    (key) => {
      const entry = targetByKey.get(key) ?? nowByKey.get(key)
      return entry
        ? [
            {
              key,
              label: entry.label,
              ideal: entry.ideal,
              now: nowByKey.get(key),
              target: targetByKey.get(key),
            },
          ]
        : []
    },
  )
  const goalSizes = sizesForBody(goal, sizes ?? {}, body, garmentFit ?? {})

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_20rem] gap-12">
      <div className="sticky top-10 flex flex-col gap-8 self-start">
        <div className="grid grid-cols-2 gap-6">
          {[
            { label: 'Now', figure: body },
            { label: 'Target', figure: goal },
          ].map(({ label, figure }) => (
            <figure key={label} className="flex flex-col items-center gap-3">
              <div className="h-[30rem] w-full border border-line bg-surface">
                <BodyFigure body={figure} outfit={outfit} label={`${label} physique`} />
              </div>
              <figcaption className="label-caps text-fg-muted">{label}</figcaption>
            </figure>
          ))}
        </div>

        {rows.length > 0 && (
          <table className="w-full text-[13px] tabular-nums">
            <thead>
              <tr className="text-[10px] tracking-[0.14em] text-fg-muted uppercase">
                <th className="pb-2 text-left font-normal">Proportion</th>
                <th className="pb-2 text-right font-normal">Now</th>
                <th className="pb-2 text-right font-normal">Target</th>
                <th className="pb-2 text-right font-normal">Balanced</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.key}>
                  <td className="py-2">{row.label}</td>
                  <td
                    className={cx('py-2 text-right', row.now && !row.now.good && 'text-fg-muted')}
                  >
                    {row.now?.value ?? '—'}
                  </td>
                  <td
                    className={cx(
                      'py-2 text-right',
                      row.target && !row.target.good && 'text-fg-muted',
                    )}
                  >
                    {row.target?.value ?? '—'}
                  </td>
                  <td className="py-2 text-right text-fg-muted">{row.ideal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex items-baseline justify-between">
          <span className="label-caps">Shape your target</span>
          {!readOnly && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setValue('goalBody', {}, { shouldDirty: true })}
            >
              Reset to now
            </Button>
          )}
        </div>
        {SLIDERS.map((slider) => (
          <Controller
            key={slider.key}
            name={`goalBody.${slider.key}`}
            control={control}
            render={({ field }) => (
              <Slider
                label={slider.label}
                value={field.value ?? body[slider.key] ?? fallback[slider.key] ?? slider.min}
                onValueChange={field.onChange}
                min={slider.min}
                max={slider.max}
                step={slider.step}
                format={(value) => `${value} ${slider.unit}`}
                disabled={readOnly}
              />
            )}
          />
        ))}

        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <span className="label-caps text-fg-muted">Sizes at your target</span>
          <p className="text-sm">{describeSizes(goalSizes) || 'Add your chest and waist'}</p>
          {!readOnly && describeSizes(goalSizes) && (
            <Button
              size="sm"
              className="w-fit"
              onClick={() =>
                setValue(
                  'targetSizes',
                  {
                    top: goalSizes.top,
                    waistIn: goalSizes.waistIn,
                    inseamIn: goalSizes.inseamIn,
                    shoeUk: sizes?.shoeUk,
                    footCm: sizes?.footCm,
                  },
                  { shouldDirty: true },
                )
              }
            >
              Use as target sizes
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-4 border-t border-line pt-5">
          <Switch label="Add outfit" checked={dressed} onCheckedChange={setDressed} />
          {dressed && (
            <>
              {data.outfits.length > 0 && (
                <Select
                  label="From a saved outfit"
                  options={data.outfits.map((entry) => ({
                    value: entry.id,
                    label: entry.name ?? 'Untitled outfit',
                  }))}
                  value={null}
                  onValueChange={fromOutfit}
                  placeholder="Pick an outfit"
                />
              )}
              {(Object.keys(SLOT_LABELS) as Slot[]).map((slot) => (
                <Select
                  key={slot}
                  label={SLOT_LABELS[slot]}
                  options={optionsFor(slot)}
                  value={picked[slot] ?? null}
                  onValueChange={(id) =>
                    setPicked((current) => ({ ...current, [slot]: id ?? undefined }))
                  }
                  placeholder="None"
                  clearable
                />
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
