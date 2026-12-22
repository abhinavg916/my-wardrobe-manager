import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Receipt } from 'lucide-react'
import { useState } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, IconButton } from '@/components/ui/button'
import { Badge, Spinner } from '@/components/ui/display'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '@/components/ui/item'
import { billsQuery } from '@/lib/api/queries'
import { formatRelativeDay } from '@/lib/format'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { readOnly } from '@/lib/read-only'
import { BillUploadDialog } from '@/common/bill-upload-dialog'
import { billProgress, billTitle, billWhen, isWorking, statusText } from './bill-utils'

export function BillsPage() {
  const navigate = useNavigate()
  const pending = usePendingDeletes()
  const { data: all } = useSuspenseQuery(billsQuery)
  const [uploading, setUploading] = useState(false)
  const bills = all
    .filter((bill) => !pending.has(bill.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <Page
      title="Bills"
      leading={
        <IconButton
          icon={ArrowLeft}
          label="Closet"
          onClick={() => void navigate({ to: '/closet' })}
        />
      }
      actions={
        !readOnly && (
          <Button variant="primary" icon={Receipt} onClick={() => setUploading(true)}>
            Add from a bill
          </Button>
        )
      }
    >
      {bills.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No bills yet"
          description="Upload a shop's bill and Claude finds each piece online for you to add to your closet."
        />
      ) : (
        <ItemGroup>
          {bills.map((bill) => (
            <Item
              key={bill.id}
              variant="outline"
              render={<Link to="/bills/$billId" params={{ billId: bill.id }} />}
            >
              <ItemContent>
                <ItemTitle>{billTitle(bill)}</ItemTitle>
                {billWhen(bill) && <ItemDescription>{billWhen(bill)}</ItemDescription>}
              </ItemContent>
              <ItemActions>
                <span className="text-sm text-muted-foreground">
                  {billProgress(bill) ??
                    formatRelativeDay(toLocalIsoDate(new Date(bill.createdAt)))}
                </span>
                <Badge tone={bill.status === 'failed' ? 'danger' : 'neutral'}>
                  {isWorking(bill) && <Spinner size={12} />}
                  {statusText[bill.status]}
                </Badge>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      )}
      <BillUploadDialog open={uploading} onOpenChange={setUploading} />
    </Page>
  )
}
