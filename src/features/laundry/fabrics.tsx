import { Link } from '@tanstack/react-router'
import type { Machine } from '#shared/fabrics/care.ts'
import { CARE_LEVEL_LABELS, careStepLabel, FIBRE_CARE, TEXTILE_CARE } from '#shared/fabrics/care.ts'
import type { Fibre, Textile } from '#shared/fabrics/taxonomy.ts'
import { TEXTILE_TRAITS, TEXTILE_WEAR, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import { usualFibre } from '#shared/fabrics/read-fabric.ts'
import type { Season } from '#shared/model/schema.ts'
import { SEASONS } from '#shared/model/schema.ts'
import { Alert, AlertDescription } from '@/components/ui/display'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { seasonLabels } from '@/common/labels'
import { capitalize, plural } from '@/lib/format'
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

const headCell =
  'sticky top-0 z-10 bg-background after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border'

const cell = 'align-top whitespace-normal'

const CARE_ROWS = [
  { key: 'wash', label: 'Wash' },
  { key: 'dry', label: 'Dry' },
  { key: 'iron', label: 'Iron' },
  { key: 'conditioner', label: 'Conditioner' },
] as const

export function FabricName({ textile, onOpen }: { textile: Textile; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onOpen()
      }}
      className="text-left font-medium underline-offset-4 hover:underline"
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
  const { textile, pieces, madeOf, kinds } = fabric
  const care = TEXTILE_CARE[textile]
  const wear = TEXTILE_WEAR[textile]
  const settings = care.method?.[machine]
  return (
    <TableRow onClick={() => onOpen(textile)} className="cursor-pointer">
      <TableCell className={cell}>
        <FabricName textile={textile} onOpen={() => onOpen(textile)} />
      </TableCell>
      <TableCell className={cell}>{kinds}</TableCell>
      <TableCell className={cell}>{capitalize(madeOf)}</TableCell>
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
      <TableCell className={cell}>{seasonPhrase(wear.seasons)}</TableCell>
      <TableCell className={cell}>{wear.occasions}</TableCell>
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

export function FabricTable({
  owned,
  machine,
  onOpen,
}: {
  owned: readonly OwnedFabric[]
  machine: Machine
  onOpen: (textile: Textile) => void
}) {
  const ownedTextiles = new Set(owned.map((entry) => entry.textile))
  const others = TEXTILES.filter((textile) => !ownedTextiles.has(textile)).map(unownedFabric)

  return (
    <table className="w-full table-fixed caption-bottom text-sm">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={`${headCell} w-32`}>Fabric</TableHead>
          <TableHead className={`${headCell} w-36`}>Garments</TableHead>
          <TableHead className={`${headCell} w-32`}>Made of</TableHead>
          <TableHead className={`${headCell} w-16`}>Pieces</TableHead>
          <TableHead className={`${headCell} w-32`}>Season</TableHead>
          <TableHead className={`${headCell} w-36`}>Occasion</TableHead>
          <TableHead className={`${headCell} w-40`}>Machine</TableHead>
          <TableHead className={`${headCell} w-36`}>Soak</TableHead>
          <TableHead className={headCell}>Products and how often</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {owned.map((fabric) => (
          <FabricRow key={fabric.textile} fabric={fabric} machine={machine} onOpen={onOpen} />
        ))}
        {owned.length > 0 && others.length > 0 && (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={9} className="pt-8 font-medium text-muted-foreground">
              Not in your closet yet
            </TableCell>
          </TableRow>
        )}
        {others.map((fabric) => (
          <FabricRow key={fabric.textile} fabric={fabric} machine={machine} onOpen={onOpen} />
        ))}
      </TableBody>
    </table>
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
