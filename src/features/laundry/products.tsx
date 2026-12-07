import { sumBy } from 'es-toolkit'
import type { CareNeed, Machine } from '#shared/fabrics/care.ts'
import {
  CARE_NEED_LABELS,
  CARE_NEEDS,
  careNeeds,
  productsFor,
  TEXTILE_CARE,
} from '#shared/fabrics/care.ts'
import { TEXTILE_TRAITS } from '#shared/fabrics/taxonomy.ts'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ProductEntry, productName } from './care-parts'
import type { OwnedFabric } from './fabrics'

const headCell =
  'sticky top-0 z-10 bg-background after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border'

const cell = 'align-top whitespace-normal'

type NeedRow = { need: CareNeed; fabrics: readonly OwnedFabric[]; pieces: number }

function Picks({ need, machine, tier }: { need: CareNeed; machine: Machine; tier: string }) {
  const picks = productsFor(need, machine).filter((product) => product.tier === tier)
  return (
    <ul className="flex flex-col gap-3">
      {picks.map((product) => (
        <li key={productName(product)}>
          <ProductEntry product={product} withNote withTier={false} />
        </li>
      ))}
    </ul>
  )
}

function NeedTableRow({ row, machine }: { row: NeedRow; machine: Machine }) {
  const usedOn = row.fabrics.map(({ textile }) => TEXTILE_TRAITS[textile].label).join(' · ')
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell className={cell}>
        <span className="block font-medium">{CARE_NEED_LABELS[row.need]}</span>
        {usedOn && <span className="block text-xs text-muted-foreground">For {usedOn}</span>}
      </TableCell>
      <TableCell className={`${cell} text-muted-foreground tabular-nums`}>
        {row.pieces > 0 && row.pieces}
      </TableCell>
      <TableCell className={cell}>
        <Picks need={row.need} machine={machine} tier="budget" />
      </TableCell>
      <TableCell className={cell}>
        <Picks need={row.need} machine={machine} tier="premium" />
      </TableCell>
    </TableRow>
  )
}

export function ProductsTable({
  owned,
  machine,
}: {
  owned: readonly OwnedFabric[]
  machine: Machine
}) {
  const rows: NeedRow[] = CARE_NEEDS.map((need) => {
    const fabrics = owned.filter(({ textile }) => careNeeds(TEXTILE_CARE[textile]).includes(need))
    return { need, fabrics, pieces: sumBy(fabrics, (fabric) => fabric.pieces) }
  })
  const needed = rows.filter((row) => row.pieces > 0).sort((a, b) => b.pieces - a.pieces)
  const notYet = rows.filter((row) => row.pieces === 0)

  return (
    <table className="w-full table-fixed caption-bottom text-sm">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={`${headCell} w-80`}>Product</TableHead>
          <TableHead className={`${headCell} w-20`}>Pieces</TableHead>
          <TableHead className={headCell}>Budget</TableHead>
          <TableHead className={headCell}>Premium</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {needed.map((row) => (
          <NeedTableRow key={row.need} row={row} machine={machine} />
        ))}
        {needed.length > 0 && notYet.length > 0 && (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={4} className="pt-8 font-medium text-muted-foreground">
              Not needed by your fabrics yet
            </TableCell>
          </TableRow>
        )}
        {notYet.map((row) => (
          <NeedTableRow key={row.need} row={row} machine={machine} />
        ))}
      </TableBody>
    </table>
  )
}
