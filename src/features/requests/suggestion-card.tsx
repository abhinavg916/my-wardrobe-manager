import { Link } from '@tanstack/react-router'
import { ExternalLink, Heart, X } from 'lucide-react'
import type { ItemRequest, RequestSuggestion } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { useAddSuggestion, useSkipSuggestion } from '@/lib/api/queries'
import { cx } from '@/lib/cx'
import { formatPrice } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '@/common/closet-data'
import { ColorDots } from '@/common/colors'
import { ItemVisual } from '@/common/item-visual'

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\d?\./, '')

export function SuggestionCard({
  request,
  suggestion,
  data,
}: {
  request: ItemRequest
  suggestion: RequestSuggestion
  data: ClosetData
}) {
  const add = useAddSuggestion()
  const skip = useSkipSuggestion()
  const skipped = suggestion.verdict === 'skipped'
  const added = suggestion.verdict === 'added'
  const item = suggestion.itemId
    ? data.items.find((entry) => entry.id === suggestion.itemId)
    : undefined
  const ids = { requestId: request.id, suggestionId: suggestion.id }

  return (
    <article className={cx('group flex flex-col gap-3', skipped && 'opacity-45')}>
      <ItemVisual item={suggestion} swapOnHover className="aspect-[2/3]" />
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[11px] leading-4 tracking-[0.08em] uppercase">{suggestion.name}</h3>
          <ColorDots colors={suggestion.colors} />
        </div>
        <p className="truncate text-[11px] leading-4 text-fg-muted">
          {[suggestion.brand, suggestion.price !== undefined && formatPrice(suggestion.price)]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      {suggestion.why && <p className="text-xs leading-5 text-fg-muted">{suggestion.why}</p>}
      {suggestion.link && (
        <a
          href={suggestion.link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-1 text-xs text-fg-muted hover:text-fg hover:underline"
        >
          {suggestion.retailer ?? hostOf(suggestion.link)}
          <ExternalLink size={11} />
        </a>
      )}
      {added ? (
        item ? (
          <Link
            to="/items/$itemId"
            params={{ itemId: item.id }}
            className="label-caps inline-flex w-fit items-center gap-1.5 text-fg hover:underline"
          >
            <Heart size={12} />
            On your wishlist
          </Link>
        ) : (
          <span className="label-caps text-fg-muted">Added, since removed</span>
        )
      ) : (
        !readOnly && (
          <div className="flex items-center gap-2">
            {skipped ? (
              <Button
                size="sm"
                variant="ghost"
                disabled={skip.isPending}
                onClick={() => skip.mutate({ ...ids, skip: false })}
              >
                Undo skip
              </Button>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  icon={Heart}
                  disabled={add.isPending}
                  onClick={() => add.mutate(ids)}
                >
                  Add to wishlist
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={X}
                  disabled={skip.isPending}
                  onClick={() => skip.mutate({ ...ids, skip: true })}
                >
                  Skip
                </Button>
              </>
            )}
          </div>
        )
      )}
    </article>
  )
}
