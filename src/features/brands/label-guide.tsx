import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import type { BrandGuide, BrandLine } from '#shared/brands/labels.ts'
import { LINE_KIND_LABELS, lineOf } from '#shared/brands/labels.ts'
import type { Brand, Item } from '#shared/model/schema.ts'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  toneText,
} from '@/components/ui/display'
import { Reveal, RevealToggle } from '@/components/ui/reveal'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import {
  ConfidenceWord,
  LineSummary,
  SourceHosts,
  SourceLinks,
  WorthTag,
} from '@/common/brand-lines'
import { ItemVisual } from '@/common/item-visual'
import { statusTones } from '@/common/labels'

const FIRST_LINES = 4

const FIRST_DETAILS = 3

function Columns({ withPieces }: { withPieces: boolean }) {
  return (
    <colgroup>
      <col className="w-60" />
      <col />
      <col className="w-36" />
      <col className="w-28" />
      {withPieces && <col className="w-28" />}
    </colgroup>
  )
}

function LineRows({
  lines,
  counts,
  withPieces,
  onOpen,
}: {
  lines: readonly BrandLine[]
  counts: ReadonlyMap<string, number>
  withPieces: boolean
  onOpen: (line: BrandLine) => void
}) {
  return lines.map((line) => {
    const notes = [
      !line.inIndia && 'Not sold in India',
      line.confidence === 'community' && 'Community claim',
    ].filter(Boolean)
    return (
      <TableRow key={line.name} onClick={() => onOpen(line)} className="cursor-pointer">
        <TableCell className="align-top whitespace-normal">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onOpen(line)
            }}
            className="text-left font-medium underline-offset-4 hover:underline"
          >
            {line.name}
          </button>
          {notes.length > 0 && (
            <span className="block text-xs text-muted-foreground">{notes.join(' · ')}</span>
          )}
        </TableCell>
        <TableCell className="align-top whitespace-normal text-muted-foreground">
          {line.spot}
        </TableCell>
        <TableCell className="align-top">
          <Badge tone="outline">{LINE_KIND_LABELS[line.kind]}</Badge>
        </TableCell>
        <TableCell className="align-top">
          <WorthTag worth={line.worthIt} />
        </TableCell>
        {withPieces && (
          <TableCell className="align-top text-muted-foreground tabular-nums">
            {counts.get(line.name) || ''}
          </TableCell>
        )}
      </TableRow>
    )
  })
}

function LinesTable({
  guide,
  counts,
  onOpen,
}: {
  guide: BrandGuide
  counts: ReadonlyMap<string, number>
  onOpen: (line: BrandLine) => void
}) {
  const [showAll, setShowAll] = useState(false)
  const withPieces = counts.size > 0
  const first = guide.lines.slice(0, FIRST_LINES)
  const rest = guide.lines.slice(FIRST_LINES)
  const rows = { counts, withPieces, onOpen }

  return (
    <div className="flex flex-col gap-2">
      <Table className="table-fixed">
        <Columns withPieces={withPieces} />
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Line</TableHead>
            <TableHead>How to spot it</TableHead>
            <TableHead>What it is</TableHead>
            <TableHead>Worth it</TableHead>
            {withPieces && <TableHead>Your pieces</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          <LineRows lines={first} {...rows} />
        </TableBody>
      </Table>
      {rest.length > 0 && (
        <>
          <Reveal open={showAll}>
            <Table className="table-fixed">
              <Columns withPieces={withPieces} />
              <TableBody>
                <LineRows lines={rest} {...rows} />
              </TableBody>
            </Table>
          </Reveal>
          <div>
            <RevealToggle open={showAll} onOpenChange={setShowAll}>
              {showAll ? 'Fewer lines' : `All ${guide.lines.length} lines`}
            </RevealToggle>
          </div>
        </>
      )}
    </div>
  )
}

function Checks({ guide }: { guide: BrandGuide }) {
  const [showAll, setShowAll] = useState(false)
  const details = (list: BrandGuide['hidden']) =>
    list.map((detail) => (
      <div key={detail.what}>
        <dt>{detail.what}</dt>
        <dd className="text-muted-foreground">
          {detail.means} <SourceHosts sources={detail.sources} />
          {detail.confidence !== 'verified' && (
            <span className="text-xs">
              {' · '}
              <ConfidenceWord confidence={detail.confidence} />
            </span>
          )}
        </dd>
      </div>
    ))
  const rest = guide.hidden.slice(FIRST_DETAILS)

  return (
    <div className="grid grid-cols-2 gap-10">
      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">What to check</h3>
        <ul className="flex list-disc flex-col gap-1.5 pl-4 text-sm text-muted-foreground">
          {guide.checks.map((check) => (
            <li key={check}>{check}</li>
          ))}
        </ul>
      </section>
      {guide.hidden.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">Hidden details</h3>
          <dl className="flex flex-col gap-3 text-sm">
            {details(guide.hidden.slice(0, FIRST_DETAILS))}
          </dl>
          {rest.length > 0 && (
            <>
              <Reveal open={showAll}>
                <dl className="flex flex-col gap-3 text-sm">{details(rest)}</dl>
              </Reveal>
              <div>
                <RevealToggle open={showAll} onOpenChange={setShowAll}>
                  {showAll ? 'Fewer details' : `All ${guide.hidden.length} details`}
                </RevealToggle>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export function LabelGuide({
  guide,
  pieces,
  brand,
  onOpen,
}: {
  guide: BrandGuide
  pieces: readonly Item[]
  brand: Brand
  onOpen: (line: BrandLine) => void
}) {
  const counts = new Map<string, number>()
  for (const item of pieces) {
    const line = lineOf(item, brand)
    if (line) counts.set(line.name, (counts.get(line.name) ?? 0) + 1)
  }

  return (
    <Card className="max-w-6xl">
      <CardHeader>
        <CardTitle>Labels and lines</CardTitle>
        <CardDescription>{guide.summary}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-8">
        {guide.lines.length > 0 && <LinesTable guide={guide} counts={counts} onOpen={onOpen} />}
        <Checks guide={guide} />
      </CardContent>
    </Card>
  )
}

export function LineSheet({
  guide,
  lineName,
  brand,
  pieces,
  onClose,
}: {
  guide: BrandGuide
  lineName: string | undefined
  brand: Brand
  pieces: readonly Item[]
  onClose: () => void
}) {
  const [shown, setShown] = useState(lineName)
  if (lineName && lineName !== shown) setShown(lineName)
  const line = guide.lines.find((entry) => entry.name === shown)
  const inLine = line ? pieces.filter((item) => lineOf(item, brand)?.name === line.name) : []

  return (
    <Sheet open={Boolean(lineName && line)} onOpenChange={(open) => !open && onClose()}>
      {line && (
        <SheetContent
          title={line.name}
          description={`${LINE_KIND_LABELS[line.kind]} · ${brand.name}`}
        >
          <div className="flex flex-col gap-6 text-sm">
            <LineSummary line={line} />
            {inLine.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="font-medium">Your pieces</h3>
                <ul className="flex flex-col gap-2">
                  {inLine.map((item) => (
                    <li key={item.id}>
                      <Link
                        to="/items/$itemId"
                        params={{ itemId: item.id }}
                        className="flex items-center gap-3 rounded-lg hover:bg-muted"
                      >
                        <ItemVisual item={item} className="aspect-[2/3] w-8 rounded-md" />
                        <span className="min-w-0 flex-1 truncate">{item.name}</span>
                        {item.status === 'wishlist' && (
                          <span className={cn('text-xs', toneText[statusTones.wishlist])}>
                            Wishlist
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="flex flex-col gap-2">
              <h3 className="font-medium">Sources</h3>
              <SourceLinks sources={line.sources} />
            </section>
          </div>
        </SheetContent>
      )}
    </Sheet>
  )
}
