import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, CircleAlert, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ItemRequest } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle, Spinner } from '@/components/ui/display'
import { queryKeys, requestsQuery, useRetryRequest } from '@/lib/api/queries'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { readOnly } from '@/lib/read-only'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { useClosetData } from '@/common/closet-data'
import { requestProgress, requestTags } from './request-utils'
import { SuggestionCard } from './suggestion-card'

function minutesSince(iso: string | undefined, now: number) {
  if (!iso) return undefined
  return Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000))
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => setNow(Date.now()), 15_000)
    return () => clearInterval(timer)
  }, [active])
  return now
}

function Progress({ request }: { request: ItemRequest }) {
  const working = request.status === 'queued' || request.status === 'researching'
  const now = useNow(working)
  if (!working) return null
  const minutes = minutesSince(request.startedAt, now)
  return (
    <Alert className="max-w-3xl">
      <Spinner />
      <AlertTitle>
        {request.status === 'queued'
          ? 'Waiting for Claude to start…'
          : `Claude is researching${minutes ? ` · ${minutes} min so far` : ''}`}
      </AlertTitle>
      <AlertDescription>
        It usually takes 3 to 10 minutes; you can leave this page.
      </AlertDescription>
    </Alert>
  )
}

export function RequestPage({ requestId }: { requestId: string }) {
  const data = useClosetData()
  const navigate = useNavigate()
  const pending = usePendingDeletes()
  const { data: requests } = useSuspenseQuery(requestsQuery)
  const retry = useRetryRequest()
  const undoableDelete = useUndoableDelete()
  const request = pending.has(requestId)
    ? undefined
    : requests.find((entry) => entry.id === requestId)
  const back = (
    <IconButton
      icon={ArrowLeft}
      label="All requests"
      onClick={() => void navigate({ to: '/requests' })}
    />
  )

  if (!request) {
    return (
      <Page title="Request not found" leading={back}>
        <EmptyState
          icon={Search}
          title="Request not found"
          description="It may have been deleted."
          action={
            <Link to="/requests" className={buttonClasses('secondary')}>
              All requests
            </Link>
          }
        />
      </Page>
    )
  }

  const working = request.status === 'queued' || request.status === 'researching'
  const tags = requestTags(request, data)
  const open = request.suggestions.filter((entry) => entry.verdict !== 'skipped')
  const skipped = request.suggestions.filter((entry) => entry.verdict === 'skipped')

  return (
    <Page
      width="full"
      title={request.text}
      subtitle={[...tags, requestProgress(request)].filter(Boolean).join(' · ')}
      leading={back}
      actions={
        !readOnly && (
          <>
            {!working && (
              <Button
                icon={RotateCcw}
                disabled={retry.isPending}
                onClick={() => retry.mutate(request.id)}
              >
                {request.status === 'failed' ? 'Try again' : 'Find more'}
              </Button>
            )}
            <IconButton
              icon={Trash2}
              label="Delete request"
              title="Delete request"
              disabled={working}
              onClick={() => {
                undoableDelete({
                  id: request.id,
                  path: `/requests/${request.id}`,
                  title: 'Request deleted',
                  invalidate: [queryKeys.requests],
                })
                void navigate({ to: '/requests' })
              }}
            />
          </>
        )
      }
    >
      <div className="flex flex-col gap-10">
        <Progress request={request} />
        {request.status === 'failed' && request.error && (
          <Alert variant="destructive" className="max-w-3xl">
            <CircleAlert />
            <AlertTitle>Research failed</AlertTitle>
            <AlertDescription>{request.error}</AlertDescription>
          </Alert>
        )}
        {request.summary && (
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{request.summary}</p>
        )}
        {request.suggestions.length > 0 && (
          <div className="grid grid-cols-4 gap-4">
            {[...open, ...skipped].map((suggestion) => (
              <SuggestionCard
                key={suggestion.id}
                request={request}
                suggestion={suggestion}
                data={data}
              />
            ))}
          </div>
        )}
        <details>
          <summary className="text-sm font-medium text-muted-foreground hover:text-foreground">
            The prompt Claude got
          </summary>
          <pre className="mt-3 max-h-[28rem] overflow-auto rounded-lg bg-muted p-4 text-xs leading-5 whitespace-pre-wrap text-muted-foreground">
            {request.prompt}
          </pre>
        </details>
      </div>
    </Page>
  )
}
