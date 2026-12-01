import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Outfit, WearLogInput, WearLogInputData } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { Tab, Tabs, TabsList, TabsPanel } from '@/components/ui/choice'
import { Field, Input } from '@/components/ui/field'
import { cx } from '@/lib/cx'
import { fieldStateProps } from '@/lib/form'
import { plural } from '@/lib/format'
import { ItemPicker } from '@/common/item-picker'
import type { ClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems, outfitStatusLine, outfitTitle, outfitWear } from '@/common/outfit-items'
import { isLoggable, logCandidates, logFormSchema, logLabel } from './log-utils'
import { useLogWear } from '@/common/use-wear-today'
import { WearDateInput } from './wear-date-input'

type ComposerTab = 'outfit' | 'pieces'

function byHabit(data: ClosetData) {
  return (a: Outfit, b: Outfit) => {
    const lastA = outfitWear(a.id, data.wearLogs).lastWorn ?? ''
    const lastB = outfitWear(b.id, data.wearLogs).lastWorn ?? ''
    return lastB.localeCompare(lastA) || (b.rating ?? 0) - (a.rating ?? 0)
  }
}

function OutfitChooser({
  data,
  outfits,
  selectedId,
  onSelect,
}: {
  data: ClosetData
  outfits: readonly Outfit[]
  selectedId: string | undefined
  onSelect: (outfit: Outfit) => void
}) {
  const [q, setQ] = useState('')
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean)
  const visible = outfits.filter((outfit) => {
    const text = [
      outfitTitle(outfit),
      ...outfit.tags,
      ...outfitItems(outfit, data).map((i) => i.name),
    ]
      .join(' ')
      .toLowerCase()
    return tokens.every((token) => text.includes(token))
  })
  return (
    <div className="flex flex-col gap-4">
      <div className="w-72">
        <Input
          icon={Search}
          value={q}
          onValueChange={setQ}
          placeholder="Search outfits…"
          aria-label="Search outfits"
        />
      </div>
      {visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-fg-muted">No outfits match.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-6">
          {visible.map((outfit) => {
            const items = outfitItems(outfit, data)
            const isSelected = outfit.id === selectedId
            return (
              <button
                key={outfit.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(outfit)}
                className="group flex flex-col gap-2 text-left"
              >
                <span
                  className={cx(
                    'relative block outline-offset-2 transition-[outline-color]',
                    isSelected
                      ? 'outline-2 outline-fg'
                      : 'outline-1 outline-transparent group-hover:outline-line-strong',
                  )}
                >
                  <OutfitCollage items={items} className="aspect-[4/5]" />
                  {isSelected && (
                    <span className="absolute top-0 right-0 grid size-6 place-items-center bg-fg text-canvas">
                      <Check size={14} strokeWidth={2.5} />
                    </span>
                  )}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="truncate text-[11px] leading-4 tracking-[0.06em] uppercase">
                    {outfitTitle(outfit)}
                  </span>
                  <span className="truncate text-[11px] leading-4 text-fg-muted">
                    {outfitStatusLine(outfit, items, data)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function LogComposer({ data }: { data: ClosetData }) {
  const { logWear, isPending } = useLogWear()
  const loggable = useMemo(
    () => data.outfits.filter((outfit) => isLoggable(outfit, data)).sort(byHabit(data)),
    [data],
  )
  const blockedCount = data.outfits.length - loggable.length
  const [tab, setTab] = useState<ComposerTab>(loggable.length > 0 ? 'outfit' : 'pieces')

  const { control, handleSubmit, setValue, reset, getValues, formState } = useForm<
    WearLogInput,
    unknown,
    WearLogInputData
  >({
    resolver: zodResolver(logFormSchema),
    defaultValues: { date: toLocalIsoDate(), itemIds: [], outfitId: '' },
  })

  const itemIds = useWatch({ control, name: 'itemIds' })
  const outfitId = useWatch({ control, name: 'outfitId' }) || undefined
  const candidates = useMemo(() => logCandidates(data, itemIds), [data, itemIds])

  const setSelection = (nextItemIds: string[], nextOutfitId: string | undefined) => {
    const options = { shouldDirty: true, shouldValidate: formState.isSubmitted }
    setValue('itemIds', nextItemIds, options)
    setValue('outfitId', nextItemIds.length > 0 ? (nextOutfitId ?? '') : '', options)
  }

  const selectOutfit = (outfit: Outfit) => {
    if (outfit.id === outfitId) setSelection([], undefined)
    else
      setSelection(
        outfitItems(outfit, data).map((item) => item.id),
        outfit.id,
      )
  }

  const togglePiece = (id: string) =>
    setSelection(
      itemIds.includes(id) ? itemIds.filter((other) => other !== id) : [...itemIds, id],
      outfitId,
    )

  const submit = handleSubmit((input) =>
    logWear(logLabel(input, data), input, () =>
      reset({ date: getValues('date'), itemIds: [], outfitId: '' }),
    ),
  )

  const summary =
    itemIds.length === 0
      ? 'Choose an outfit or pick the pieces you wore.'
      : `${logLabel({ itemIds, outfitId }, data)} · ${plural(itemIds.length, 'piece')}`

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-6"
      aria-label="Log what you wore"
    >
      <Controller
        name="date"
        control={control}
        render={({ field, fieldState }) => (
          <Field label="When" {...fieldStateProps(fieldState)}>
            <WearDateInput
              ref={field.ref}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
            />
          </Field>
        )}
      />

      <Tabs value={tab} onValueChange={(next: ComposerTab) => setTab(next)}>
        <TabsList>
          <Tab value="outfit">From an outfit</Tab>
          <Tab value="pieces">Pick pieces</Tab>
        </TabsList>
        <TabsPanel value="outfit" className="pt-6">
          {loggable.length === 0 ? (
            <div className="border border-line px-6 py-10 text-center">
              <p className="text-sm">No outfits are ready to log yet.</p>
              <p className="mt-1 text-sm text-fg-muted">
                {blockedCount > 0
                  ? `${plural(blockedCount, 'outfit')} still ${blockedCount === 1 ? 'has' : 'have'} wishlist or retired pieces. `
                  : ''}
                Outfits made only of pieces you own show up here.
              </p>
              <Button variant="secondary" className="mt-5" onClick={() => setTab('pieces')}>
                Pick pieces instead
              </Button>
            </div>
          ) : (
            <OutfitChooser
              data={data}
              outfits={loggable}
              selectedId={outfitId}
              onSelect={selectOutfit}
            />
          )}
        </TabsPanel>
        <TabsPanel value="pieces" className="pt-6">
          <ItemPicker
            data={data}
            candidates={candidates}
            selected={itemIds}
            onToggle={togglePiece}
          />
        </TabsPanel>
      </Tabs>

      <div className="sticky bottom-0 -mx-1 flex items-center gap-4 border-t border-fg bg-canvas px-1 py-4">
        <div className="min-w-0 flex-1">
          <p className={cx('truncate text-sm', itemIds.length === 0 && 'text-fg-muted')}>
            {summary}
          </p>
          {formState.errors.itemIds?.message && (
            <p className="mt-0.5 text-xs text-danger">{formState.errors.itemIds.message}</p>
          )}
        </div>
        <Button type="submit" variant="primary" disabled={isPending} focusableWhenDisabled>
          Log wear
        </Button>
      </div>
    </form>
  )
}
