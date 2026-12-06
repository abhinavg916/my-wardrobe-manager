import { useState } from 'react'
import type { Control } from 'react-hook-form'
import { useWatch } from 'react-hook-form'
import type * as z from 'zod'
import type { BodyStats, ProfileSchema } from '#shared/model/schema.ts'
import { proportions } from '#shared/profile/proportions.ts'
import { profileLookup } from '#shared/stylist/context.ts'
import { Switch } from '@/components/ui/choice'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { ClosetData } from '@/common/closet-data'
import type { FigureOutfit } from './body-figure'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { BodyFigure } from './body-figure'

type ProfileValues = z.input<typeof ProfileSchema>
type Slot = 'top' | 'layer' | 'bottom' | 'shoes'

const SLOT_LABELS: Record<Slot, string> = {
  top: 'Top',
  layer: 'Layer',
  bottom: 'Bottoms',
  shoes: 'Shoes',
}

const defined = (body: BodyStats | undefined): BodyStats =>
  Object.fromEntries(Object.entries(body ?? {}).filter(([, value]) => value !== undefined))

export function GoalVisualizer({
  control,
  data,
}: {
  control: Control<ProfileValues>
  data: ClosetData
}) {
  const body = defined(useWatch({ control, name: 'body' }))
  const goalOnly = defined(useWatch({ control, name: 'goalBody' }))
  const goal: BodyStats = {
    ...body,
    ...goalOnly,
    lowWaistIn:
      goalOnly.lowWaistIn ??
      (body.lowWaistIn && body.waistIn && goalOnly.waistIn
        ? body.lowWaistIn + (goalOnly.waistIn - body.waistIn) / 3
        : body.lowWaistIn),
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

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_20rem] gap-12">
      <div className="sticky top-10 flex flex-col gap-8 self-start">
        <div className="grid grid-cols-2 gap-6">
          {[
            { label: 'Now', figure: body },
            { label: 'Target', figure: goal },
          ].map(({ label, figure }) => (
            <figure key={label} className="flex flex-col items-center gap-3">
              <div className="h-[42rem] w-full rounded-lg border">
                <BodyFigure body={figure} outfit={outfit} label={`${label} physique`} />
              </div>
              <figcaption className="text-sm font-medium text-muted-foreground">{label}</figcaption>
            </figure>
          ))}
        </div>

        {rows.length > 0 && (
          <Table className="tabular-nums">
            <TableHeader>
              <TableRow className="text-xs text-muted-foreground">
                <TableHead>Proportion</TableHead>
                <TableHead className="text-right">Now</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Balanced</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.key}>
                  <TableCell>{row.label}</TableCell>
                  <TableCell
                    className={cn(
                      'text-right',
                      row.now && !row.now.good && 'text-muted-foreground',
                    )}
                  >
                    {row.now?.value ?? '—'}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right',
                      row.target && !row.target.good && 'text-muted-foreground',
                    )}
                  >
                    {row.target?.value ?? '—'}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{row.ideal}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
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
