import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import type { Machine } from '#shared/fabrics/care.ts'
import {
  CARE_LEVEL_LABELS,
  CARE_LEVELS,
  careStepLabel,
  FIBRE_CARE,
  TEXTILE_CARE,
} from '#shared/fabrics/care.ts'
import type { Fibre, Textile } from '#shared/fabrics/taxonomy.ts'
import { TEXTILE_TRAITS, TEXTILE_WEAR, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import { usualFibre } from '#shared/fabrics/read-fabric.ts'
import type { Season } from '#shared/model/schema.ts'
import { SEASONS } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import {
  Alert,
  AlertDescription,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { seasonLabels } from '@/common/labels'
import { capitalize, plural } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CareProducts, MachineLine, WaterTemperature } from './care-parts'

export type OwnedFabric = {
  textile: Textile
  pieces: number
  fibres: Set<Fibre>
  madeOf: string
  kinds: string
}

const unownedFabric = (textile: Textile): OwnedFabric => ({
  textile,
  pieces: 0,
  fibres: new Set<Fibre>(),
  madeOf: `usually ${usualFibre(textile)}`,
  kinds: TEXTILE_WEAR[textile].uses,
})

function seasonPhrase(seasons: readonly Season[]) {
  if (seasons.length === SEASONS.length) return 'All year'
  const [missing, ...more] = SEASONS.filter((season) => !seasons.includes(season))
  if (missing && more.length === 0) return `All but ${seasonLabels[missing].toLowerCase()}`
  return capitalize(seasons.map((season) => seasonLabels[season].toLowerCase()).join(', '))
}

export type FabricPanel = { textile?: Textile; open: boolean }

const cell = 'align-top whitespace-normal'

const CARE_ROWS = [
  { key: 'wash', label: 'Wash' },
  { key: 'dry', label: 'Dry' },
  { key: 'iron', label: 'Iron' },
  { key: 'conditioner', label: 'Conditioner' },
] as const

export function FabricName({
  textile,
  muted = false,
  onOpen,
}: {
  textile: Textile
  muted?: boolean
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onOpen()
      }}
      className={cn(
        'text-left font-medium underline-offset-4 hover:underline',
        muted && 'text-muted-foreground',
      )}
    >
      {TEXTILE_TRAITS[textile].label}
    </button>
  )
}

function FabricRow({
  fabric,
  machine,
  onOpen,
}: {
  fabric: OwnedFabric
  machine: Machine
  onOpen: (textile: Textile) => void
}) {
  const { textile, pieces, kinds } = fabric
  const care = TEXTILE_CARE[textile]
  const settings = care.method?.[machine]
  return (
    <TableRow onClick={() => onOpen(textile)} className="cursor-pointer">
      <TableCell className={cell}>
        <FabricName textile={textile} muted={pieces === 0} onOpen={() => onOpen(textile)} />
        <span className="block text-xs text-muted-foreground">{kinds}</span>
      </TableCell>
      <TableCell className={cell}>
        {pieces > 0 && (
          <Link
            to="/closet"
            search={{ fabric: [textile] }}
            onClick={(event) => event.stopPropagation()}
            className="text-muted-foreground tabular-nums underline-offset-4 hover:text-foreground hover:underline"
          >
            {pieces}
          </Link>
        )}
      </TableCell>
      {settings && care.method ? (
        <>
          <TableCell className={cell}>
            <span className="block">{settings.cycle}</span>
            <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              <WaterTemperature water={settings.water} />
              <span aria-hidden>·</span>
              {settings.spin}
            </span>
          </TableCell>
          <TableCell className={`${cell} text-muted-foreground`}>{care.method.soak}</TableCell>
        </>
      ) : (
        <TableCell colSpan={2} className={`${cell} text-muted-foreground`}>
          {care.wash}
        </TableCell>
      )}
      <TableCell className={cell}>
        <ul className="flex flex-col gap-1">
          {care.routine.map((step) => (
            <li key={careStepLabel(step)}>
              {careStepLabel(step)}
              <span className="text-muted-foreground">: {step.often}</span>
            </li>
          ))}
        </ul>
      </TableCell>
    </TableRow>
  )
}

function FabricGroup({
  title,
  fabrics,
  machine,
  onOpen,
}: {
  title: string
  fabrics: readonly OwnedFabric[]
  machine: Machine
  onOpen: (textile: Textile) => void
}) {
  const washed = fabrics.some((fabric) => TEXTILE_CARE[fabric.textile].method)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-60">Fabric</TableHead>
              <TableHead className="w-20">Pieces</TableHead>
              {washed ? (
                <>
                  <TableHead className="w-52">Machine settings</TableHead>
                  <TableHead className="w-64">Soak</TableHead>
                </>
              ) : (
                <TableHead colSpan={2} className="w-116">
                  How to clean
                </TableHead>
              )}
              <TableHead>Products and how often</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fabrics.map((fabric) => (
              <FabricRow key={fabric.textile} fabric={fabric} machine={machine} onOpen={onOpen} />
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

const byLabel = (a: OwnedFabric, b: OwnedFabric) =>
  TEXTILE_TRAITS[a.textile].label.localeCompare(TEXTILE_TRAITS[b.textile].label)

export function FabricGroups({
  owned,
  machine,
  onOpen,
}: {
  owned: readonly OwnedFabric[]
  machine: Machine
  onOpen: (textile: Textile) => void
}) {
  const [showOthers, setShowOthers] = useState(owned.length === 0)
  const ownedTextiles = new Set(owned.map((entry) => entry.textile))
  const others = TEXTILES.filter((textile) => !ownedTextiles.has(textile))
    .map(unownedFabric)
    .sort(byLabel)
  const levelOf = (fabric: OwnedFabric) => TEXTILE_CARE[fabric.textile].level
  const groups = CARE_LEVELS.map((level) => ({
    level,
    fabrics: [
      ...owned.filter((fabric) => levelOf(fabric) === level),
      ...(showOthers ? others.filter((fabric) => levelOf(fabric) === level) : []),
    ],
  })).filter((group) => group.fabrics.length > 0)

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <FabricGroup
          key={group.level}
          title={CARE_LEVEL_LABELS[group.level]}
          fabrics={group.fabrics}
          machine={machine}
          onOpen={onOpen}
        />
      ))}
      {owned.length > 0 && others.length > 0 && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowOthers((shown) => !shown)}>
            {showOthers
              ? "Hide fabrics you don't own"
              : `Show ${plural(others.length, 'fabric')} you don't own`}
          </Button>
        </div>
      )}
    </div>
  )
}

export function FabricSheet({
  panel,
  owned,
  machine,
  onClose,
}: {
  panel: FabricPanel
  owned: readonly OwnedFabric[]
  machine: Machine
  onClose: () => void
}) {
  const textile = panel.textile
  const entry = textile
    ? (owned.find((fabric) => fabric.textile === textile) ?? unownedFabric(textile))
    : undefined
  const care = textile ? TEXTILE_CARE[textile] : undefined
  const notes = entry
    ? [...entry.fibres].flatMap((fibre) => {
        const note = FIBRE_CARE[fibre]
        return note ? [note] : []
      })
    : []

  return (
    <Sheet open={panel.open} onOpenChange={(open) => !open && onClose()}>
      {textile && care && (
        <SheetContent
          title={TEXTILE_TRAITS[textile].label}
          description={[
            CARE_LEVEL_LABELS[care.level],
            entry && entry.pieces > 0 && plural(entry.pieces, 'piece'),
          ]
            .filter(Boolean)
            .join(' · ')}
        >
          <div className="flex flex-col gap-5 text-sm">
            {care.method && <MachineLine care={care} machine={machine} />}
            <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5">
              {entry && (
                <>
                  <dt className="text-muted-foreground">Made of</dt>
                  <dd>{capitalize(entry.madeOf)}</dd>
                </>
              )}
              <dt className="text-muted-foreground">Season</dt>
              <dd>{seasonPhrase(TEXTILE_WEAR[textile].seasons)}</dd>
              <dt className="text-muted-foreground">Occasion</dt>
              <dd>{TEXTILE_WEAR[textile].occasions}</dd>
              {CARE_ROWS.map((row) => (
                <div key={row.key} className="contents">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd>{care[row.key]}</dd>
                </div>
              ))}
            </dl>
            {care.tip && <p className="text-muted-foreground">{care.tip}</p>}
            {notes.map((note) => (
              <Alert key={note}>
                <AlertDescription>{note}</AlertDescription>
              </Alert>
            ))}
            <CareProducts routine={care.routine} machine={machine} />
            {entry && entry.pieces > 0 && (
              <Link
                to="/closet"
                search={{ fabric: [textile] }}
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                See the {plural(entry.pieces, 'piece')} in your closet
              </Link>
            )}
          </div>
        </SheetContent>
      )}
    </Sheet>
  )
}
