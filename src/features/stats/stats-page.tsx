import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMemo } from 'react'
import * as z from 'zod'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { TEXTILE_TRAITS } from '#shared/fabrics/taxonomy.ts'
import type { CategoryGroup } from '#shared/model/schema.ts'
import { CATEGORY_GROUPS } from '#shared/model/schema.ts'
import { isOwned, notWornSince, sortItems, wearStatsFor } from '#shared/stats/wear-stats.ts'
import type { DressLevel } from '#shared/wardrobe/balance.ts'
import { wardrobeBalance } from '#shared/wardrobe/balance.ts'
import { wardrobeScore } from '#shared/scores/wardrobe-score.ts'
import { Page } from '@/components/layout/page'
import { Switch } from '@/components/ui/choice'
import { formatRelativeDay, plural } from '@/lib/format'
import { Swatch } from '@/common/colors'
import { ItemVisual } from '@/common/item-visual'
import { formatScore, ScoreBadge } from '@/common/score-badge'
import {
  colorFamilyLabels,
  fitLabels,
  groupLabels,
  patternLabels,
  seasonLabels,
} from '@/common/labels'
import { useClosetData } from '@/common/closet-data'
import { Link } from '@tanstack/react-router'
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
    return {
      logged: data.wearLogs.length > 0,
      mostWorn: sortItems(worn, data.wearIndex, 'most-worn').slice(0, TOP),
      leastWorn: sortItems(
        owned.filter((item) => item.status !== 'stored'),
        data.wearIndex,
        'least-worn',
      ).slice(0, TOP),
      idle: notWornSince(owned, data.wearIndex, today, IDLE_DAYS),
    }
  }, [data.items, data.wearIndex, data.wearLogs.length, today])

  const groupCount = (group: CategoryGroup) =>
    balance.groups.find((entry) => entry.key === group)?.count ?? 0
  const categoryGroups = CATEGORY_GROUPS.map((group) => ({
    group,
    rows: balance.categories.filter((entry) => entry.key.group === group),
  })).filter((entry) => entry.rows.length > 0)
  const maxCategory = Math.max(1, ...balance.categories.map((entry) => entry.count))
  const fitted = balance.fits.reduce((sum, entry) => sum + entry.count, 0)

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
                  className="text-[28px] leading-9"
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
      <div className="grid grid-cols-3 gap-x-12 gap-y-16">
        <Panel title="Colours" aside={`${Math.round(balance.neutralShare * 100)}% neutral clothes`}>
          <BarList
            limit={LIMIT}
            rows={balance.colours.map(({ key, count }) => ({
              key,
              label: colorFamilyLabels[key],
              leading: <Swatch color={{ family: key }} size={12} />,
              value: count,
            }))}
          />
        </Panel>

        <Panel title="Seasons">
          <table className="w-full text-[13px] tabular-nums">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="pb-2 text-left font-normal" />
                <th className="pb-2 text-right font-normal">Tops</th>
                <th className="pb-2 text-right font-normal">Bottoms</th>
                <th className="pb-2 text-right font-normal">Shoes</th>
                <th className="pb-2 text-right font-normal">Layers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {balance.seasons.map((row) => (
                <tr key={row.season}>
                  <td className="py-2">{seasonLabels[row.season]}</td>
                  {[row.tops, row.bottoms, row.shoes, row.layers].map((count, index) => (
                    <td
                      key={index}
                      className={
                        count === 0 ? 'py-2 text-right text-muted-foreground' : 'py-2 text-right'
                      }
                    >
                      {count}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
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

        <Panel title="Types">
          <div className="flex flex-col gap-6">
            {categoryGroups.map(({ group, rows }) => (
              <div key={group} className="flex flex-col gap-2.5">
                <h3 className="text-xs text-muted-foreground">
                  {groupLabels[group]} · {rows.reduce((sum, row) => sum + row.count, 0)}
                </h3>
                <BarList
                  max={maxCategory}
                  rows={rows.map(({ key, count }) => ({
                    key: key.id,
                    label: key.name,
                    value: count,
                  }))}
                />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Brands">
          <BarList
            limit={LIMIT}
            rows={balance.brands.map(({ key, count }) => ({
              key: key ?? 'none',
              label: key ? (data.lookups.brands.get(key)?.name ?? 'Unknown') : 'No brand',
              value: count,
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
            }))}
          />
        </Panel>

        <Panel title="Patterns">
          <BarList
            rows={balance.patterns.map(({ key, count }) => ({
              key,
              label: patternLabels[key],
              value: count,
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
              }))}
            />
          </Panel>
        )}
      </div>

      {wear.logged && (
        <div className="mt-20 grid grid-cols-3 gap-x-12 gap-y-16">
          <Panel title="Most worn">
            <ItemRankList
              data={data}
              entries={wear.mostWorn.map((item) => {
                const stats = wearStatsFor(data.wearIndex, item.id)
                return {
                  item,
                  value: `${stats.count}×`,
                  hint: stats.lastWorn ? `Last ${formatRelativeDay(stats.lastWorn)}` : undefined,
                }
              })}
            />
          </Panel>
          <Panel title="Least worn">
            <ItemRankList
              data={data}
              entries={wear.leastWorn.map((item) => {
                const stats = wearStatsFor(data.wearIndex, item.id)
                return { item, value: stats.count === 0 ? 'Never' : `${stats.count}×` }
              })}
            />
          </Panel>
          <Panel
            title={`Not worn in ${IDLE_DAYS}+ days`}
            aside={wear.idle.length > 0 ? plural(wear.idle.length, 'piece') : undefined}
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
        </div>
      )}
    </Page>
  )
}
