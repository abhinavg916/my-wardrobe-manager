import { Link } from '@tanstack/react-router'
import type { Machine } from '#shared/fabrics/care.ts'
import { CARE_LEVEL_LABELS, FIBRE_CARE, TEXTILE_CARE } from '#shared/fabrics/care.ts'
import type { Fibre, Textile } from '#shared/fabrics/taxonomy.ts'
import { TEXTILE_TRAITS, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/display'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { plural } from '@/lib/format'
import { CareProducts, MachineLine, WaterTemperature } from './care-parts'

export type OwnedFabric = { textile: Textile; pieces: number; fibres: Set<Fibre> }

export type FabricPanel = { textile?: Textile; open: boolean }

const headCell =
  'sticky top-0 z-10 bg-background after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border'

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

export function FabricTable({
  owned,
  machine,
  showAll,
  onShowAll,
  onOpen,
}: {
  owned: readonly OwnedFabric[]
  machine: Machine
  showAll: boolean
  onShowAll: (showAll: boolean) => void
  onOpen: (textile: Textile) => void
}) {
  const ownedTextiles = new Set(owned.map((entry) => entry.textile))
  const others = TEXTILES.filter((textile) => !ownedTextiles.has(textile))
  const rows = [
    ...owned,
    ...(showAll || owned.length === 0
      ? others.map((textile) => ({ textile, pieces: 0, fibres: new Set<Fibre>() }))
      : []),
  ]

  return (
    <div className="flex flex-col gap-4">
      <table className="w-full table-fixed caption-bottom text-sm">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={`${headCell} w-44`}>Fabric</TableHead>
            <TableHead className={`${headCell} w-24`}>Pieces</TableHead>
            <TableHead className={`${headCell} w-36`}>Care</TableHead>
            <TableHead className={`${headCell} w-44`}>Cycle</TableHead>
            <TableHead className={`${headCell} w-36`}>Water</TableHead>
            <TableHead className={`${headCell} w-28`}>Spin</TableHead>
            <TableHead className={headCell}>Soak</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ textile, pieces }) => {
            const care = TEXTILE_CARE[textile]
            const settings = care.method?.[machine]
            return (
              <TableRow key={textile} onClick={() => onOpen(textile)} className="cursor-pointer">
                <TableCell>
                  <FabricName textile={textile} onOpen={() => onOpen(textile)} />
                </TableCell>
                <TableCell>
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
                <TableCell className="truncate text-muted-foreground">
                  {care.method ? CARE_LEVEL_LABELS[care.level] : 'No water'}
                </TableCell>
                {settings && care.method ? (
                  <>
                    <TableCell className="truncate">{settings.cycle}</TableCell>
                    <TableCell>
                      <WaterTemperature water={settings.water} />
                    </TableCell>
                    <TableCell className="tabular-nums">{settings.spin}</TableCell>
                    <TableCell className="truncate text-muted-foreground">
                      {care.method.soak}
                    </TableCell>
                  </>
                ) : (
                  <TableCell colSpan={4} className="truncate text-muted-foreground">
                    {care.wash}
                  </TableCell>
                )}
              </TableRow>
            )
          })}
        </TableBody>
      </table>
      {owned.length > 0 && others.length > 0 && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => onShowAll(!showAll)}>
            {showAll ? 'Only your fabrics' : `All ${plural(TEXTILES.length, 'fabric')}`}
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
  const entry = owned.find((fabric) => fabric.textile === textile)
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
          description={[CARE_LEVEL_LABELS[care.level], entry && plural(entry.pieces, 'piece')]
            .filter(Boolean)
            .join(' · ')}
        >
          <div className="flex flex-col gap-5 text-sm">
            {care.method && <MachineLine care={care} machine={machine} />}
            <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5">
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
            {care.needs.length > 0 && <CareProducts needs={care.needs} machine={machine} />}
            {entry && (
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
