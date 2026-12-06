import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Search, Send } from 'lucide-react'
import { useState } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, IconButton } from '@/components/ui/button'
import { Spinner } from '@/components/ui/display'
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
          onClick={() => void navigate({ to: '/', search: { status: 'wishlist' } })}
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
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {requests.map((request) => {
            const tags = requestTags(request, data)
            const progress = requestProgress(request)
            return (
              <li key={request.id}>
                <Link
                  to="/requests/$requestId"
                  params={{ requestId: request.id }}
                  className="grid grid-cols-[8rem_minmax(0,1fr)_auto] items-baseline gap-6 py-5 transition-colors hover:bg-card"
                >
                  <span className="text-sm font-medium flex items-center gap-2 pl-2">
                    {(request.status === 'queued' || request.status === 'researching') && (
                      <Spinner size={12} />
                    )}
                    <span className={request.status === 'failed' ? 'text-destructive' : undefined}>
                      {statusText[request.status]}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm">{request.text}</span>
                    {tags.length > 0 && (
                      <span className="truncate text-xs text-muted-foreground">
                        {tags.join(' · ')}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col items-end gap-1 pr-2 text-xs text-muted-foreground">
                    {progress && <span className="text-foreground">{progress}</span>}
                    <span>{formatRelativeDay(toLocalIsoDate(new Date(request.createdAt)))}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <RequestItemDialog open={asking} onOpenChange={setAsking} data={data} />
    </Page>
  )
}
