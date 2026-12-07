import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Search, Send } from 'lucide-react'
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
import { requestsQuery } from '@/lib/api/queries'
import { formatRelativeDay } from '@/lib/format'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { readOnly } from '@/lib/read-only'
import { useClosetData } from '@/common/closet-data'
import { RequestItemDialog } from '@/common/request-item-dialog'
import { requestProgress, requestTags, statusText } from './request-utils'

export function RequestsPage() {
  const data = useClosetData()
  const navigate = useNavigate()
  const pending = usePendingDeletes()
  const { data: all } = useSuspenseQuery(requestsQuery)
  const [asking, setAsking] = useState(false)
  const requests = all
    .filter((request) => !pending.has(request.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <Page
      title="Requests"
      leading={
        <IconButton
          icon={ArrowLeft}
          label="Wishlist"
          onClick={() => void navigate({ to: '/closet', search: { status: 'wishlist' } })}
        />
      }
      actions={
        !readOnly && (
          <Button variant="primary" icon={Send} onClick={() => setAsking(true)}>
            Request item
          </Button>
        )
      }
    >
      {requests.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No requests yet"
          description="Describe a piece you want and Claude researches real products for you to review."
        />
      ) : (
        <ItemGroup>
          {requests.map((request) => {
            const tags = requestTags(request, data)
            const progress = requestProgress(request)
            const working = request.status === 'queued' || request.status === 'researching'
            return (
              <Item
                key={request.id}
                variant="outline"
                render={<Link to="/requests/$requestId" params={{ requestId: request.id }} />}
              >
                <ItemContent>
                  <ItemTitle>{request.text}</ItemTitle>
                  {tags.length > 0 && <ItemDescription>{tags.join(' · ')}</ItemDescription>}
                </ItemContent>
                <ItemActions>
                  <span className="text-sm text-muted-foreground">
                    {progress ?? formatRelativeDay(toLocalIsoDate(new Date(request.createdAt)))}
                  </span>
                  <Badge tone={request.status === 'failed' ? 'danger' : 'neutral'}>
                    {working && <Spinner size={12} />}
                    {statusText[request.status]}
                  </Badge>
                </ItemActions>
              </Item>
            )
          })}
        </ItemGroup>
      )}
      <RequestItemDialog open={asking} onOpenChange={setAsking} data={data} />
    </Page>
  )
}
