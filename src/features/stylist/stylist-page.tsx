import { useNavigate, useSearch } from '@tanstack/react-router'
import { Shuffle, Sparkles } from 'lucide-react'
import { useMemo } from 'react'
import type { CategoryGroup, Weather } from '#shared/schema.ts'
import { WEATHERS } from '#shared/schema.ts'
import { findGaps, suggestOutfits } from '#shared/stylist.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { ChoiceChips, Switch } from '@/components/ui/choice'
import { Select } from '@/components/ui/select'
import { formatDate, formatWeekday } from '@/lib/format'
import { weatherLabels } from '../items/labels'
import { occasionOptions } from '../items/options'
import { useClosetData } from '../items/use-closet-data'
import { weatherIcons } from '../items/weather-icons'
import { GapsList } from './gaps-list'
import type { StylistSearch } from './stylist-context'
import { seedForDay, useStylistContext } from './stylist-context'
import { SuggestionCard } from './suggestion-card'

const weatherOptions = WEATHERS.map((weather) => ({
  value: weather,
  label: weatherLabels[weather],
  icon: weatherIcons[weather],
}))

const slotNouns: Record<CategoryGroup, string> = {
  tops: 'tops',
  bottoms: 'bottoms',
  footwear: 'shoes',
  outerwear: 'outerwear',
  innerwear: 'innerwear',
  accessories: 'accessories',
}

function clean(search: StylistSearch): StylistSearch {
  return {
    occasion: search.occasion || undefined,
    weather: search.weather,
    wishlist: search.wishlist || undefined,
    seed: search.seed,
  }
}

export function StylistPage() {
  const data = useClosetData()
  const ctx = useStylistContext(data)
  const search = useSearch({ from: '/stylist' })
  const navigate = useNavigate({ from: '/stylist' })
  const update = (patch: Partial<StylistSearch>) =>
    void navigate({ search: (previous) => clean({ ...previous, ...patch }), replace: true })

  const occasion = search.occasion
    ? data.occasions.find((entry) => entry.id === search.occasion)
    : undefined

  const result = useMemo(
    () =>
      suggestOutfits(ctx, {
        occasionId: occasion?.id,
        weather: search.weather,
        includeWishlist: search.wishlist ?? false,
        seed: search.seed ?? seedForDay(ctx.today),
        count: 4,
      }),
    [ctx, occasion?.id, search.weather, search.wishlist, search.seed],
  )
  const gaps = useMemo(() => findGaps(ctx), [ctx])

  const filtered = Boolean(occasion) || Boolean(search.weather)
  const missing = result.missing.map((group) => slotNouns[group])

  return (
    <Page
      bare
      width="full"
      title="Stylist"
      subtitle={`What to wear on ${formatWeekday(ctx.today)}, ${formatDate(ctx.today)}`}
      actions={
        <Button
          size="sm"
          icon={Shuffle}
          onClick={() => update({ seed: Math.floor(Math.random() * 2 ** 31) + 1 })}
        >
          Shuffle
        </Button>
      }
    >
      <div className="mb-8 flex flex-wrap items-end gap-x-8 gap-y-4 border-b border-line pb-5">
        <div className="w-60">
          <Select
            label="Occasion"
            options={occasionOptions(data)}
            clearable
            placeholder="Any occasion"
            value={occasion?.id ?? null}
            onValueChange={(next) => update({ occasion: next ?? undefined })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="label-caps">Weather</span>
          <ChoiceChips
            aria-label="Weather"
            options={weatherOptions}
            value={search.weather ?? null}
            onValueChange={(weather: Weather | null) => update({ weather: weather ?? undefined })}
          />
        </div>
        <div className="ml-auto pb-2">
          <Switch
            label="Include wishlist pieces"
            checked={search.wishlist ?? false}
            onCheckedChange={(wishlist) => update({ wishlist })}
          />
        </div>
      </div>

      {result.suggestions.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Not enough to put a look together"
          description={
            missing.length > 0
              ? `There are no ${missing.join(' or ')} ${search.wishlist ? 'on your wishlist or ' : ''}in your closet${filtered ? ' for this occasion and weather' : ''}.${search.wishlist ? '' : ' Include wishlist pieces to plan ahead.'}`
              : 'Try another occasion or weather.'
          }
          action={
            <div className="flex gap-2">
              {!search.wishlist && (
                <Button variant="primary" onClick={() => update({ wishlist: true })}>
                  Include wishlist pieces
                </Button>
              )}
              {filtered && (
                <Button onClick={() => update({ occasion: undefined, weather: undefined })}>
                  Any occasion and weather
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-4 gap-6">
          {result.suggestions.map((suggestion, index) => (
            <SuggestionCard
              key={suggestion.key}
              suggestion={suggestion}
              index={index}
              data={data}
              occasionId={occasion?.id}
              occasionName={occasion?.name}
              today={ctx.today}
            />
          ))}
        </div>
      )}

      <section className="mt-16 flex flex-col gap-4">
        <header className="flex items-baseline justify-between border-b border-fg pb-2">
          <h2 className="label-caps">Wardrobe gaps</h2>
          <span className="text-xs text-fg-muted">What would make your closet work harder</span>
        </header>
        <GapsList gaps={gaps} data={data} />
      </section>
    </Page>
  )
}
