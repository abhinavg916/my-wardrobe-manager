import { Link } from '@tanstack/react-router'
import { ExternalLink, Heart, X } from 'lucide-react'
import type { ItemRequest, RequestSuggestion } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { useAddSuggestion, useSkipSuggestion } from '@/lib/api/queries'
import { cn } from '@/lib/utils'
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
    <Card size="sm" className={cn('group pt-0', skipped && 'opacity-50')}>
      <ItemVisual item={suggestion} swapOnHover className="aspect-[2/3] rounded-none" />
      <CardHeader>
        <CardTitle>{suggestion.name}</CardTitle>
        <CardDescription>
          {[suggestion.brand, suggestion.price !== undefined && formatPrice(suggestion.price)]
            .filter(Boolean)
            .join(' · ')}
        </CardDescription>
        <CardAction>
          <ColorDots colors={suggestion.colors} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2">
        {suggestion.why && <p className="text-muted-foreground">{suggestion.why}</p>}
        {suggestion.link && (
          <a
            href={suggestion.link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {suggestion.retailer ?? hostOf(suggestion.link)}
            <ExternalLink className="size-3.5" />
          </a>
        )}
      </CardContent>
      {(added || !readOnly) && (
        <CardFooter>
          {added ? (
            item ? (
              <Link
                to="/items/$itemId"
                params={{ itemId: item.id }}
                className="inline-flex w-fit items-center gap-1.5 font-medium underline-offset-4 hover:underline"
              >
                <Heart className="size-3.5" />
                On your wishlist
              </Link>
            ) : (
              <span className="text-muted-foreground">Added, since removed</span>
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
        </CardFooter>
      )}
    </Card>
  )
}
