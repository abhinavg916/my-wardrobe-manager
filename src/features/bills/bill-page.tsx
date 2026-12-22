import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, CircleAlert, Plus, Receipt, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Bill } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle, Spinner } from '@/components/ui/display'
import { toast } from '@/components/ui/toast'
import { billsQuery, queryKeys, useAddBillLine, useRetryBill } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { readOnly } from '@/lib/read-only'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { useClosetData } from '@/common/closet-data'
import { BillLineCard } from './bill-line-card'
import { billProgress, billTitle, billWhen, isWorking, lineMatch } from './bill-utils'

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => setNow(Date.now()), 15_000)
    return () => clearInterval(timer)
  }, [active])
  return now
}

function Progress({ bill }: { bill: Bill }) {
  const working = isWorking(bill)
  const now = useNow(working)
  if (!working) return null
  const minutes = bill.startedAt
    ? Math.max(0, Math.floor((now - Date.parse(bill.startedAt)) / 60_000))
    : 0
  return (
    <Alert className="max-w-3xl">
      <Spinner />
      <AlertTitle>
        {bill.status === 'queued'
          ? 'Waiting for Claude to start…'
          : `Claude is reading the bill and finding each piece${minutes ? ` · ${minutes} min so far` : ''}`}
      </AlertTitle>
      <AlertDescription>
        It usually takes 3 to 10 minutes; you can leave this page.
      </AlertDescription>
    </Alert>
  )
}

export function BillPage({ billId }: { billId: string }) {
  const data = useClosetData()
  const navigate = useNavigate()
  const pending = usePendingDeletes()
  const { data: bills } = useSuspenseQuery(billsQuery)
  const retry = useRetryBill()
  const add = useAddBillLine()
  const undoableDelete = useUndoableDelete()
  const [addingAll, setAddingAll] = useState(false)
  const bill = pending.has(billId) ? undefined : bills.find((entry) => entry.id === billId)
  const back = (
    <IconButton
      icon={ArrowLeft}
      label="All bills"
      onClick={() => void navigate({ to: '/bills' })}
    />
  )

  if (!bill) {
    return (
      <Page title="Bill not found" leading={back}>
        <EmptyState
          icon={Receipt}
          title="Bill not found"
          description="It may have been deleted."
          action={
            <Link to="/bills" className={buttonClasses('secondary')}>
              All bills
            </Link>
          }
        />
      </Page>
    )
  }

  const working = isWorking(bill)
  const open = bill.lines.filter((line) => line.verdict !== 'skipped')
  const skipped = bill.lines.filter((line) => line.verdict === 'skipped')
  const addable = bill.lines.flatMap((line) => {
    if (line.verdict) return []
    const match = lineMatch(line, data.items)
    if (match?.owned) return []
    if (match) return [{ lineId: line.id, wishlistItemId: match.item.id }]
    return line.categoryId ? [{ lineId: line.id }] : []
  })

  const addAll = async () => {
    setAddingAll(true)
    let count = 0
    for (const entry of addable) {
      const done = await add.mutateAsync({ billId: bill.id, ...entry }).then(
        () => true,
        () => false,
      )
      if (!done) break
      count++
    }
    setAddingAll(false)
    if (count > 0) toast.success(`Added ${plural(count, 'piece')} to your closet`)
  }

  return (
    <Page
      width="full"
      title={billTitle(bill)}
      subtitle={[billWhen(bill), billProgress(bill)].filter(Boolean).join(' · ')}
      leading={back}
      actions={
        !readOnly && (
          <>
            {addable.length > 1 && (
              <Button
                variant="primary"
                icon={Plus}
                disabled={addingAll || add.isPending}
                onClick={() => void addAll()}
              >
                Add all {addable.length}
              </Button>
            )}
            {bill.status === 'failed' && (
              <Button
                icon={RotateCcw}
                disabled={retry.isPending}
                onClick={() => retry.mutate(bill.id)}
              >
                Try again
              </Button>
            )}
            <IconButton
              icon={Trash2}
              label="Delete bill"
              title="Delete bill"
              disabled={working || addingAll}
              onClick={() => {
                undoableDelete({
                  id: bill.id,
                  path: `/bills/${bill.id}`,
                  title: 'Bill deleted',
                  invalidate: [queryKeys.bills],
                })
                void navigate({ to: '/bills' })
              }}
            />
          </>
        )
      }
    >
      <div className="flex flex-col gap-10">
        <Progress bill={bill} />
        {bill.status === 'failed' && bill.error && (
          <Alert variant="destructive" className="max-w-3xl">
            <CircleAlert />
            <AlertTitle>Reading the bill failed</AlertTitle>
            <AlertDescription>{bill.error}</AlertDescription>
          </Alert>
        )}
        {bill.summary && (
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{bill.summary}</p>
        )}
        {bill.lines.length > 0 && (
          <div className="grid grid-cols-4 gap-4">
            {[...open, ...skipped].map((line) => (
              <BillLineCard key={line.id} bill={bill} line={line} data={data} />
            ))}
          </div>
        )}
        {bill.prompt && (
          <details>
            <summary className="text-sm font-medium text-muted-foreground hover:text-foreground">
              The prompt Claude got
            </summary>
            <pre className="mt-3 max-h-[28rem] overflow-auto rounded-lg bg-muted p-4 text-xs leading-5 whitespace-pre-wrap text-muted-foreground">
              {bill.prompt}
            </pre>
          </details>
        )}
      </div>
    </Page>
  )
}
