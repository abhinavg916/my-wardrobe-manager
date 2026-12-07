import { useState } from 'react'
import type { Control } from 'react-hook-form'
import { useWatch } from 'react-hook-form'
import type { BodyStats } from '#shared/model/schema.ts'
import type { Proportion } from '#shared/profile/proportions.ts'
import { proportions } from '#shared/profile/proportions.ts'
import { profileLookup } from '#shared/stylist/context.ts'
import { Switch } from '@/components/ui/choice'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  toneText,
} from '@/components/ui/display'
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
import type { ProfileValues } from './form-values'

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

  const wearing = outfit !== undefined && Object.values(outfit).some(Boolean)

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
    <div className="grid grid-cols-[minmax(0,1fr)_24rem] gap-10">
      <div className="sticky top-8 grid grid-cols-2 gap-6 self-start">
        <FigureCard title="Now" body={body} outfit={outfit} />
        <FigureCard title="Target" body={goal} ghost={wearing ? undefined : body} outfit={outfit} />
      </div>

      <div className="flex flex-col gap-6">
        {rows.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Proportions</CardTitle>
            </CardHeader>
            <CardContent>
              <Table className="tabular-nums">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead />
                    <TableHead className="text-right">Now</TableHead>
                    <TableHead className="text-right">Target</TableHead>
                    <TableHead className="text-right">Aim</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.key} className="hover:bg-transparent">
                      <TableCell className="whitespace-normal">{row.label}</TableCell>
                      <TableCell className="text-right">
                        <ProportionValue entry={row.now} />
                      </TableCell>
                      <TableCell className="text-right">
                        <ProportionValue entry={row.target} />
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {row.ideal}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Outfit</CardTitle>
            <CardAction>
              <Switch
                aria-label="Dress the figures"
                checked={dressed}
                onCheckedChange={setDressed}
              />
            </CardAction>
          </CardHeader>
          {dressed && (
            <CardContent className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3">
              {data.outfits.length > 0 && (
                <Select
                  label="Saved outfit"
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
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}

const amount = (value: number) => Number(value.toFixed(1))

function FigureCard({
  title,
  body,
  ghost,
  outfit,
}: {
  title: string
  body: BodyStats
  ghost?: BodyStats
  outfit?: FigureOutfit
}) {
  const facts = [
    body.weightKg !== undefined && `${amount(body.weightKg)} kg`,
    body.bodyFatPct !== undefined && `${amount(body.bodyFatPct)} % body fat`,
  ].filter(Boolean)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {facts.length > 0 && <CardDescription>{facts.join(' · ')}</CardDescription>}
        {ghost && (
          <CardAction className="flex items-center gap-2 text-xs text-muted-foreground">
            <svg width="20" height="2" aria-hidden className="text-foreground/70">
              <line
                x1="0"
                y1="1"
                x2="20"
                y2="1"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
            </svg>
            Now
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <div className="h-[32rem]">
          <BodyFigure body={body} ghost={ghost} outfit={outfit} label={`${title} physique`} />
        </div>
      </CardContent>
    </Card>
  )
}

function ProportionValue({ entry }: { entry: Proportion | undefined }) {
  if (!entry) return null
  const tone = entry.gap === 0 ? 'success' : entry.gap <= 0.1 ? 'warning' : 'serious'
  return <span className={toneText[tone]}>{entry.value.toFixed(entry.key === 'bmi' ? 1 : 2)}</span>
}
