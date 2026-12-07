import { sumBy } from 'es-toolkit'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMemo } from 'react'
import * as z from 'zod'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { TEXTILE_TRAITS } from '#shared/fabrics/taxonomy.ts'
import type { CategoryGroup } from '#shared/model/schema.ts'
import { isOwned, notWornSince, sortItems, wearStatsFor } from '#shared/stats/wear-stats.ts'
import type { DressLevel } from '#shared/wardrobe/balance.ts'
import { wardrobeBalance } from '#shared/wardrobe/balance.ts'
import { daysLogged, MIN_DAYS_LOGGED, wardrobeScore } from '#shared/scores/wardrobe-score.ts'
import { Page } from '@/components/layout/page'
import { Switch } from '@/components/ui/choice'
import { formatRelativeDay, plural } from '@/lib/format'
import { Swatch, swatchBackground } from '@/common/colors'
import { ItemVisual } from '@/common/item-visual'
import { formatScore, ScoreBadge } from '@/common/score-badge'
import { colorFamilyLabels, fitLabels, patternLabels, seasonLabels } from '@/common/labels'
import { useClosetData } from '@/common/closet-data'
import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import { SeasonDot } from '@/common/tones'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { SectionTitle } from '@/components/ui/display'
import { readOnly } from '@/lib/read-only'
import { ScoreGains } from './score-gains'
import { BarList, ItemRankList, Panel, StatTile } from './stats-parts'

export const statsSearchSchema = z.object({
  wishlist: z.boolean().optional().catch(undefined),
})

const IDLE_DAYS = 90
const TOP = 5
const LIMIT = 8

const dressLevelLabels: Record<DressLevel, string> = {
  active: 'Active & lounge',
  casual: 'Casual',
  smart: 'Smart casual',
  dressy: 'Dressy',
}

const seasonSlots = ['tops', 'bottoms', 'shoes', 'layers'] as const

const outlinedFamilies = new Set(['white', 'cream', 'beige', 'yellow', 'black', 'navy'])

const heat = (count: number, max: number) =>
  count > 0 && max > 0
    ? {
        backgroundColor: `color-mix(in oklab, var(--chart-1) ${Math.round(6 + 26 * (count / max))}%, transparent)`,
      }
    : undefined

const figureGroups: { group: CategoryGroup; label: string }[] = [
  { group: 'tops', label: 'Tops' },
  { group: 'bottoms', label: 'Bottoms' },
  { group: 'footwear', label: 'Footwear' },
  { group: 'outerwear', label: 'Layers' },
]

export function StatsPage() {
  const data = useClosetData()
  const search = useSearch({ from: '/stats' })
  const navigate = useNavigate({ from: '/stats' })
  const includeWishlist = search.wishlist ?? false
  const today = toLocalIsoDate()

  const scope = useMemo(
    () =>
      data.items.filter((item) => isOwned(item) || (includeWishlist && item.status === 'wishlist')),
    [data.items, includeWishlist],
  )
  const balance = useMemo(
    () => wardrobeBalance(scope, data.categories, data.occasions),
    [scope, data.categories, data.occasions],
  )
  const seasonMax = Object.fromEntries(
    seasonSlots.map((slot) => [slot, Math.max(0, ...balance.seasons.map((row) => row[slot]))]),
  ) as Record<(typeof seasonSlots)[number], number>
  const scores = useMemo(() => {
    const scoreOf = (withWishlist: boolean) =>
      wardrobeScore({
        items: data.items.filter(
          (item) => isOwned(item) || (withWishlist && item.status === 'wishlist'),
        ),
        categories: data.categories,
        occasions: data.occasions,
        brands: data.brands,
        wearLogs: data.wearLogs,
        today,
      })
    return { owned: scoreOf(false), withWishlist: scoreOf(true) }
  }, [data.items, data.categories, data.occasions, data.brands, data.wearLogs, today])
  const score = includeWishlist ? scores.withWishlist : scores.owned
  const otherScore = includeWishlist ? scores.owned : scores.withWishlist
  const wear = useMemo(() => {
    const owned = data.items.filter(isOwned)
    const worn = owned.filter((item) => wearStatsFor(data.wearIndex, item.id).count > 0)
    const days = daysLogged(data.wearLogs, today)
    return {
      logged: data.wearLogs.length > 0,
      days,
      habits: days >= MIN_DAYS_LOGGED,
      mostWorn: sortItems(worn, data.wearIndex, 'most-worn').slice(0, TOP),
      leastWorn: sortItems(
        owned.filter((item) => item.status !== 'stored'),
        data.wearIndex,
        'least-worn',
      ).slice(0, TOP),
      idle: notWornSince(owned, data.wearIndex, today, IDLE_DAYS),
    }
  }, [data.items, data.wearIndex, data.wearLogs, today])

  const groupCount = (group: CategoryGroup) =>
    balance.groups.find((entry) => entry.key === group)?.count ?? 0
  const fitted = sumBy(balance.fits, (entry) => entry.count)

  return (
    <Page
      bare
      title="Stats"
      toolbar={
        <div className="flex items-end justify-between gap-8">
          <div className="flex gap-12">
            <StatTile
              label="Score"
              value={
                <ScoreBadge
                  score={score}
                  label="Wardrobe score"
                  subject={includeWishlist ? 'Owned pieces and the wishlist' : 'Owned pieces'}
                  size="lg"
                />
              }
              hint={`${formatScore(otherScore.value)} ${includeWishlist ? 'owned only' : 'with wishlist'}`}
            />
            <StatTile label="Pieces" value={balance.pieces} />
            {figureGroups.map(({ group, label }) => (
              <StatTile key={group} label={label} value={groupCount(group)} />
            ))}
          </div>
          <Switch
            label="Include wishlist"
            checked={includeWishlist}
            onCheckedChange={(wishlist) =>
              void navigate({ search: { wishlist: wishlist || undefined }, replace: true })
            }
          />
        </div>
      }
    >
      <div className="flex flex-col gap-12">
        <ScoreGains score={score} />

        <section>
          <SectionTitle>When you can wear it</SectionTitle>
          <div className="grid grid-cols-3 gap-4">
            <Panel title="Seasons">
              <Table className="tabular-nums">
                <TableHeader>
                  <TableRow>
                    <TableHead />
                    <TableHead className="text-right">Tops</TableHead>
                    <TableHead className="text-right">Bottoms</TableHead>
                    <TableHead className="text-right">Shoes</TableHead>
                    <TableHead className="text-right">Layers</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {balance.seasons.map((row) => (
                    <TableRow key={row.season}>
                      <TableCell>
                        <Link
                          to="/closet"
                          search={{ season: [row.season] }}
                          className="inline-flex items-center gap-2 underline-offset-4 hover:underline"
                        >
                          <SeasonDot season={row.season} />
                          {seasonLabels[row.season]}
                        </Link>
                      </TableCell>
                      {seasonSlots.map((slot) => (
                        <TableCell
                          key={slot}
                          className={cn(
                            'text-right tabular-nums',
                            row[slot] === 0 && 'text-muted-foreground',
                          )}
                          style={heat(row[slot], seasonMax[slot])}
                        >
                          {row[slot]}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>

            <Panel title="Dress level">
              <BarList
                rows={balance.dressLevels.map(({ key, count }) => ({
                  key,
                  label: dressLevelLabels[key],
                  value: count,
                }))}
              />
            </Panel>

            <Panel title="Occasions">
              <BarList
                limit={LIMIT}
                rows={balance.occasions.map(({ key, count }) => ({
                  key: key.id,
                  label: key.name,
                  value: count,
                  filter: { occasion: [key.id] },
                }))}
              />
            </Panel>
          </div>
        </section>

        <section>
          <SectionTitle>What it&apos;s made of</SectionTitle>
          <div className="grid grid-cols-3 gap-4">
            <Panel
              title="Colours"
              aside={`${Math.round(balance.neutralShare * 100)}% neutral clothes`}
            >
              <BarList
                limit={LIMIT}
                rows={balance.colours.map(({ key, count }) => ({
                  key,
                  label: colorFamilyLabels[key],
                  leading: <Swatch color={{ family: key }} size={12} />,
                  value: count,
                  color: swatchBackground({ family: key }),
                  outlined: outlinedFamilies.has(key),
                  filter: { color: [key] },
                }))}
              />
            </Panel>

            <Panel title="Types">
              <BarList
                limit={LIMIT}
                rows={[...balance.categories]
                  .sort((a, b) => b.count - a.count)
                  .map(({ key, count }) => ({
                    key: key.id,
                    label: key.name,
                    value: count,
                    filter: { category: [key.id] },
                  }))}
              />
            </Panel>

            <Panel title="Fabrics">
              <BarList
                limit={LIMIT}
                rows={balance.textiles.map(({ key, count }) => ({
                  key,
                  label: TEXTILE_TRAITS[key].label,
                  value: count,
                  filter: { fabric: [key] },
                }))}
              />
            </Panel>

            <Panel title="Brands">
              <BarList
                limit={LIMIT}
                rows={[
                  ...balance.brands.filter(({ key }) => key),
                  ...balance.brands.filter(({ key }) => !key),
                ].map(({ key, count }) => ({
                  key: key ?? 'none',
                  label: key ? (data.lookups.brands.get(key)?.name ?? 'Unknown') : 'Unbranded',
                  value: count,
                  filter: key ? { brand: [key] } : { noBrand: true },
                }))}
              />
            </Panel>

            <Panel title="Patterns">
              <BarList
                rows={balance.patterns.map(({ key, count }) => ({
                  key,
                  label: patternLabels[key],
                  value: count,
                  filter: { pattern: [key] },
                }))}
              />
            </Panel>

            {fitted > 0 && (
              <Panel title="Fits" aside={`Set on ${plural(fitted, 'piece')}`}>
                <BarList
                  rows={balance.fits.map(({ key, count }) => ({
                    key,
                    label: fitLabels[key],
                    value: count,
                    filter: { fit: [key] },
                  }))}
                />
              </Panel>
            )}
          </div>
        </section>

        <section>
          <SectionTitle>What you wear</SectionTitle>
          {!wear.habits && (
            <p className="mb-4 text-sm text-muted-foreground">
              {wear.days === 0
                ? 'No wears logged yet'
                : `Wears logged on ${plural(wear.days, 'day')} so far`}
              : rotation, wear evenness and outfit variety join the score at {MIN_DAYS_LOGGED} days.{' '}
              {!readOnly && (
                <Link
                  to="/"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Log today&apos;s look
                </Link>
              )}
            </p>
          )}
          {wear.logged && (
            <div className="grid grid-cols-3 gap-4">
              <Panel title="Most worn">
                <ItemRankList
                  data={data}
                  entries={wear.mostWorn.map((item) => {
                    const stats = wearStatsFor(data.wearIndex, item.id)
                    return {
                      item,
                      value: `${stats.count}×`,
                      hint: stats.lastWorn
                        ? `Last ${formatRelativeDay(stats.lastWorn)}`
                        : undefined,
                    }
                  })}
                />
              </Panel>
              {wear.habits && (
                <Panel title="Least worn">
                  <ItemRankList
                    data={data}
                    entries={wear.leastWorn.map((item) => {
                      const stats = wearStatsFor(data.wearIndex, item.id)
                      return { item, value: stats.count === 0 ? 'Never' : `${stats.count}×` }
                    })}
                  />
                </Panel>
              )}
              {wear.idle.length > 0 && (
                <Panel
                  title={`Not worn in ${IDLE_DAYS}+ days`}
                  aside={
                    <Link
                      to="/closet"
                      search={{ idle: true }}
                      className="underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {plural(wear.idle.length, 'piece')}
                    </Link>
                  }
                >
                  <div className="grid grid-cols-4 gap-3">
                    {wear.idle.slice(0, 8).map(({ item }) => (
                      <Link
                        key={item.id}
                        to="/items/$itemId"
                        params={{ itemId: item.id }}
                        title={item.name}
                      >
                        <ItemVisual item={item} className="aspect-[2/3]" />
                      </Link>
                    ))}
                  </div>
                </Panel>
              )}
            </div>
          )}
        </section>
      </div>
    </Page>
  )
}
