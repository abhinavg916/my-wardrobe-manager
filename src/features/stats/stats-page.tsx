import { Link } from '@tanstack/react-router'
import { useMemo } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { CategoryGroup } from '#shared/model/schema.ts'
import { CATEGORY_GROUPS } from '#shared/model/schema.ts'
import {
  costPerWearRanking,
  countByCategory,
  countByMainColor,
  daysLoggedByWeek,
  isOwned,
  notWornSince,
  sortItems,
  totalsByBrand,
  wardrobeSummary,
  wearStatsFor,
} from '#shared/stats/wear-stats.ts'
import { Page } from '@/components/layout/page'
import { formatPrice, formatRelativeDay, plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { Swatch } from '@/common/colors'
import { ItemVisual } from '@/common/item-visual'
import { colorFamilyLabels, groupLabels } from '@/common/labels'
import { useClosetData } from '@/common/closet-data'
import type { BarRow } from './stats-parts'
import { BarList, ItemRankList, Panel, Quiet, StatTile, WeeklyChart } from './stats-parts'

const IDLE_DAYS = 90
const TOP = 5

export function StatsPage() {
  const data = useClosetData()
  const today = toLocalIsoDate()

  const stats = useMemo(() => {
    const owned = data.items.filter(isOwned)
    const worn = owned.filter((item) => wearStatsFor(data.wearIndex, item.id).count > 0)
    const ranking = costPerWearRanking(owned, data.wearIndex)
    const categoryCounts = countByCategory(data.items, data.categories)
    const groups = CATEGORY_GROUPS.map((group) => ({
      group,
      rows: categoryCounts.filter((entry) => entry.category.group === group && entry.count > 0),
    })).filter((entry) => entry.rows.length > 0)
    return {
      owned,
      summary: wardrobeSummary(data.items, data.wearLogs, data.wearIndex, today),
      weeks: daysLoggedByWeek(data.wearLogs, today),
      mostWorn: sortItems(worn, data.wearIndex, 'most-worn').slice(0, TOP),
      leastWorn: sortItems(
        owned.filter((item) => item.status !== 'stored'),
        data.wearIndex,
        'least-worn',
      ).slice(0, TOP),
      bestValue: ranking.slice(0, TOP),
      worstValue: ranking.slice(TOP).reverse().slice(0, TOP),
      idle: notWornSince(owned, data.wearIndex, today, IDLE_DAYS),
      groups,
      colors: countByMainColor(data.items),
      brands: totalsByBrand(data.items),
    }
  }, [data, today])

  const { summary } = stats
  const maxCategory = Math.max(1, ...stats.groups.flatMap((g) => g.rows.map((row) => row.count)))
  const colorRows: BarRow[] = stats.colors.map(({ family, count }) => ({
    key: family,
    label: colorFamilyLabels[family],
    leading: <Swatch color={{ family }} size={12} />,
    value: count,
  }))
  const unpriced = stats.owned.filter((item) => item.price === undefined).length
  const brandRows: BarRow[] = stats.brands
    .filter((total) => total.spent > 0)
    .map((total) => ({
      key: total.brandId ?? 'none',
      label: total.brandId
        ? (data.lookups.brands.get(total.brandId)?.name ?? 'Unknown')
        : 'No brand',
      value: total.spent,
      display: formatPrice(total.spent),
    }))

  return (
    <Page
      bare
      title="Stats"
      toolbar={
        <div className="grid grid-cols-4 gap-8">
          <StatTile
            label="Owned"
            value={plural(summary.owned, 'piece')}
            hint={`${summary.wishlist} on the wishlist`}
          />
          <StatTile
            label="Spent"
            value={formatPrice(summary.spent)}
            hint={
              summary.wishlistCost > 0
                ? `${formatPrice(summary.wishlistCost)} more on the wishlist`
                : 'on pieces you own'
            }
          />
          {summary.daysLogged > 0 && (
            <>
              <StatTile
                label="Days logged"
                value={summary.daysLogged}
                hint={`${summary.daysLoggedThisMonth} this month`}
              />
              <StatTile
                label="Avg cost per wear"
                value={
                  summary.averageCostPerWear !== undefined
                    ? formatPrice(summary.averageCostPerWear)
                    : '—'
                }
                hint={
                  summary.neverWorn > 0
                    ? `${plural(summary.neverWorn, 'piece')} never worn`
                    : 'across worn pieces with a price'
                }
              />
            </>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-20">
        {summary.daysLogged === 0 ? (
          <Quiet>
            Wear stats appear here once you log what you wear.
            {!readOnly && (
              <>
                {' '}
                <Link to="/log" className="text-fg underline underline-offset-4">
                  Log a wear
                </Link>
              </>
            )}
          </Quiet>
        ) : (
          <>
            <Panel title="Days logged per week" aside="Last 12 weeks">
              <WeeklyChart weeks={stats.weeks} />
            </Panel>
            <div className="grid grid-cols-3 gap-10">
              <Panel title="Most worn">
                {stats.mostWorn.length === 0 ? (
                  <Quiet>Log a few wears to see your favourites.</Quiet>
                ) : (
                  <ItemRankList
                    data={data}
                    entries={stats.mostWorn.map((item) => {
                      const wear = wearStatsFor(data.wearIndex, item.id)
                      return {
                        item,
                        value: `${wear.count}×`,
                        hint: wear.lastWorn
                          ? `Last ${formatRelativeDay(wear.lastWorn)}`
                          : undefined,
                      }
                    })}
                  />
                )}
              </Panel>
              <Panel title="Least worn">
                {stats.leastWorn.length === 0 ? (
                  <Quiet>No owned pieces yet.</Quiet>
                ) : (
                  <ItemRankList
                    data={data}
                    entries={stats.leastWorn.map((item) => {
                      const wear = wearStatsFor(data.wearIndex, item.id)
                      return {
                        item,
                        value: wear.count === 0 ? 'Never' : `${wear.count}×`,
                        hint: wear.lastWorn
                          ? `Last ${formatRelativeDay(wear.lastWorn)}`
                          : undefined,
                      }
                    })}
                  />
                )}
              </Panel>
              <Panel title="Best value" aside="Cost per wear">
                {stats.bestValue.length === 0 ? (
                  <Quiet>Pieces with a price show up here once you&apos;ve worn them.</Quiet>
                ) : (
                  <ItemRankList
                    data={data}
                    entries={stats.bestValue.map(({ item, wears, costPerWear }) => ({
                      item,
                      value: formatPrice(costPerWear),
                      hint: plural(wears, 'wear'),
                    }))}
                  />
                )}
              </Panel>
            </div>

            {stats.worstValue.length > 0 && (
              <Panel title="Highest cost per wear" aside="Wear these more">
                <div className="grid grid-cols-5 gap-4">
                  {stats.worstValue.map(({ item, wears, costPerWear }) => (
                    <Link
                      key={item.id}
                      to="/items/$itemId"
                      params={{ itemId: item.id }}
                      className="group flex flex-col gap-2"
                    >
                      <ItemVisual item={item} className="aspect-[2/3]" />
                      <span className="truncate text-[11px] tracking-[0.06em] uppercase group-hover:underline">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-fg-muted">
                        {formatPrice(costPerWear)} · {plural(wears, 'wear')}
                      </span>
                    </Link>
                  ))}
                </div>
              </Panel>
            )}
            <Panel
              title={`Not worn in ${IDLE_DAYS}+ days`}
              aside={stats.idle.length > 0 ? plural(stats.idle.length, 'piece') : undefined}
            >
              {stats.idle.length === 0 ? (
                <Quiet>
                  Everything in rotation has been worn (or bought) in the last {IDLE_DAYS} days.
                </Quiet>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-4 gap-y-6">
                  {stats.idle.map(({ item, lastWorn, idleDays }) => (
                    <Link
                      key={item.id}
                      to="/items/$itemId"
                      params={{ itemId: item.id }}
                      className="group flex flex-col gap-2"
                    >
                      <ItemVisual item={item} className="aspect-[2/3]" />
                      <span className="truncate text-[11px] tracking-[0.06em] uppercase group-hover:underline">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-fg-muted">
                        {lastWorn ? `${idleDays} days since worn` : `Never worn · ${idleDays} days`}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </Panel>
          </>
        )}

        <div className="grid grid-cols-3 gap-10">
          <Panel title="Main colours">
            {colorRows.length === 0 ? (
              <Quiet>No owned pieces yet.</Quiet>
            ) : (
              <BarList rows={colorRows} />
            )}
          </Panel>
          <Panel title="Pieces by category">
            {stats.groups.length === 0 ? (
              <Quiet>No owned pieces yet.</Quiet>
            ) : (
              <div className="flex flex-col gap-6">
                {stats.groups.map(({ group, rows }) => (
                  <div key={group} className="flex flex-col gap-2.5">
                    <h3 className="text-[10px] tracking-[0.14em] text-fg-muted uppercase">
                      {groupLabels[group satisfies CategoryGroup]} ·{' '}
                      {rows.reduce((sum, row) => sum + row.count, 0)}
                    </h3>
                    <BarList
                      max={maxCategory}
                      rows={rows.map(({ category, count }) => ({
                        key: category.id,
                        label: category.name,
                        value: count,
                      }))}
                    />
                  </div>
                ))}
              </div>
            )}
          </Panel>
          <Panel title="Spend by brand">
            {brandRows.length === 0 ? (
              <Quiet>Add prices to your pieces to see where the money goes.</Quiet>
            ) : (
              <BarList rows={brandRows} />
            )}
            {unpriced > 0 && brandRows.length > 0 && (
              <p className="text-xs text-fg-subtle">
                {plural(unpriced, 'owned piece')} without a price {unpriced === 1 ? 'is' : 'are'}{' '}
                left out.
              </p>
            )}
          </Panel>
        </div>
      </div>
    </Page>
  )
}
