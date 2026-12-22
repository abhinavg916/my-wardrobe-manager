import { Link } from '@tanstack/react-router'
import { Check, ExternalLink, Plus, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import type { Bill, BillLine } from '#shared/model/schema.ts'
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
import { Select } from '@/components/ui/select'
import { useAddBillLine, useSkipBillLine } from '@/lib/api/queries'
import { formatPrice } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { cn } from '@/lib/utils'
import type { ClosetData } from '@/common/closet-data'
import { ColorDots } from '@/common/colors'
import { ItemVisual } from '@/common/item-visual'
import { lineMatch } from './bill-utils'

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\d?\./, '')

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

const addsToName = (productName: string, name: string) => {
  const words = new Set(wordsOf(name))
  return wordsOf(productName).some((word) => !words.has(word))
}

const linkClass =
  'inline-flex w-fit items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'

export function BillLineCard({
  bill,
  line,
  data,
}: {
  bill: Bill
  line: BillLine
  data: ClosetData
}) {
  const add = useAddBillLine()
  const skip = useSkipBillLine()
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const skipped = line.verdict === 'skipped'
  const added = line.verdict === 'added'
  const item = line.itemId ? data.items.find((entry) => entry.id === line.itemId) : undefined
  const match = lineMatch(line, data.items)
  const ids = { billId: bill.id, lineId: line.id }
  const needsCategory = !line.categoryId && !match
  const busy = add.isPending || skip.isPending

  const details = [
    line.brand ?? bill.store,
    line.size && `Size ${line.size}`,
    line.price !== undefined && formatPrice(line.price),
    line.quantity > 1 && `× ${line.quantity}`,
  ].filter(Boolean)

  return (
    <Card size="sm" className={cn('group pt-0', skipped && 'opacity-50')}>
      <ItemVisual item={line} swapOnHover className="aspect-[2/3] rounded-none" />
      <CardHeader>
        <CardTitle>{line.name}</CardTitle>
        <CardDescription>{details.join(' · ')}</CardDescription>
        <CardAction>
          <ColorDots colors={line.colors} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2">
        {line.productName && addsToName(line.productName, line.name) && (
          <p className="text-muted-foreground">{line.productName}</p>
        )}
        {line.note && <p className="text-muted-foreground">{line.note}</p>}
        {match && (
          <p>
            {match.owned ? 'Already in your closet: ' : 'On your wishlist: '}
            <Link
              to="/items/$itemId"
              params={{ itemId: match.item.id }}
              className="font-medium underline-offset-4 hover:underline"
            >
              {match.item.name}
            </Link>
          </p>
        )}
        {line.link && (
          <a href={line.link} target="_blank" rel="noreferrer" className={linkClass}>
            {hostOf(line.link)}
            <ExternalLink className="size-3.5" />
          </a>
        )}
      </CardContent>
      {(added || !readOnly) && (
        <CardFooter className="flex-col items-stretch gap-2">
          {added ? (
            item ? (
              <Link
                to="/items/$itemId"
                params={{ itemId: item.id }}
                className="inline-flex w-fit items-center gap-1.5 font-medium underline-offset-4 hover:underline"
              >
                <Check className="size-3.5" />
                In your closet
              </Link>
            ) : (
              <span className="text-muted-foreground">Added, since removed</span>
            )
          ) : skipped ? (
            <Button
              size="sm"
              variant="ghost"
              className="w-fit"
              disabled={busy}
              onClick={() => skip.mutate({ ...ids, skip: false })}
            >
              Undo skip
            </Button>
          ) : (
            <>
              {needsCategory && (
                <Select
                  label="Category"
                  placeholder="Pick a category"
                  options={data.categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  }))}
                  value={categoryId}
                  onValueChange={setCategoryId}
                />
              )}
              <div className="flex items-center gap-2">
                {match && !match.owned ? (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={ShoppingBag}
                    disabled={busy}
                    onClick={() => add.mutate({ ...ids, wishlistItemId: match.item.id })}
                  >
                    Mark as bought
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant={match ? 'secondary' : 'primary'}
                    icon={Plus}
                    disabled={busy || (needsCategory && !categoryId)}
                    onClick={() => add.mutate({ ...ids, categoryId: categoryId ?? undefined })}
                  >
                    {match ? 'Add anyway' : 'Add to closet'}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  icon={X}
                  disabled={busy}
                  onClick={() => skip.mutate({ ...ids, skip: true })}
                >
                  Skip
                </Button>
              </div>
            </>
          )}
        </CardFooter>
      )}
    </Card>
  )
}
