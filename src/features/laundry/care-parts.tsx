import { ExternalLink, Search } from 'lucide-react'
import type { CareNeed, CareProduct, CareStep, FabricCare, Machine } from '#shared/fabrics/care.ts'
import { CARE_LEVEL_LABELS, careStepLabel, productsFor, shopLinks } from '#shared/fabrics/care.ts'
import { Badge, toneFill } from '@/components/ui/display'
import type { Tone } from '@/components/ui/display'
import { capitalize } from '@/lib/format'

export const productName = (product: CareProduct) => `${product.brand} ${product.name}`

function waterTone(water: string): Tone {
  const degrees = Number(/(\d+)\s*°C/.exec(water)?.[1])
  if (!degrees) return 'info'
  if (degrees >= 60) return 'serious'
  if (degrees >= 40) return 'warning'
  return 'info'
}

export function WaterTemperature({ water }: { water: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: toneFill[waterTone(water)] }}
      />
      {water}
    </span>
  )
}

export function MachineLine({ care, machine }: { care: FabricCare; machine: Machine }) {
  if (!care.method) return <p className="text-muted-foreground">{CARE_LEVEL_LABELS[care.level]}</p>
  const settings = care.method[machine]
  const cells = [
    { label: 'Cycle', value: settings.cycle, wide: false },
    { label: 'Water', value: <WaterTemperature water={settings.water} />, wide: false },
    { label: 'Spin', value: settings.spin, wide: false },
    { label: 'Soak', value: care.method.soak, wide: true },
  ]
  return (
    <dl className="grid grid-cols-3 gap-x-3 gap-y-2 rounded-lg border p-3">
      {cells.map((cell) => (
        <div key={cell.label} className={cell.wide ? 'col-span-3 flex gap-2' : 'flex flex-col'}>
          <dt className="text-xs leading-4 text-muted-foreground">{cell.label}</dt>
          <dd className="text-xs leading-4">{cell.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ProductLink({ product }: { product: CareProduct }) {
  const links = shopLinks(product)
  const best = links.find((link) => !link.search) ?? links[0]
  if (!best) return productName(product)
  return (
    <a
      href={best.url}
      target="_blank"
      rel="noreferrer"
      title={best.search ? `Search ${best.label}` : `Open on ${best.label}`}
      className="underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-foreground"
    >
      {productName(product)}
    </a>
  )
}

function ShopLinks({ product }: { product: CareProduct }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
      {shopLinks(product).map((link) => {
        const Icon = link.search ? Search : ExternalLink
        return (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            title={link.search ? `Search ${link.label}` : `Open on ${link.label}`}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {link.label}
            <Icon className="size-3 shrink-0" />
          </a>
        )
      })}
    </span>
  )
}

export function ProductEntry({
  product,
  withNote = false,
  withTier = true,
}: {
  product: CareProduct
  withNote?: boolean
  withTier?: boolean
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-baseline justify-between gap-3">
        <span>
          <ProductLink product={product} />
        </span>
        {withTier && (
          <Badge tone={product.tier === 'premium' ? 'violet' : 'info'} className="shrink-0">
            {product.tier}
          </Badge>
        )}
      </span>
      {withNote && product.note && (
        <span className="text-xs text-muted-foreground">{product.note}</span>
      )}
      <ShopLinks product={product} />
    </div>
  )
}

export function topPicks(need: CareNeed, machine: Machine) {
  const products = productsFor(need, machine)
  return (['budget', 'premium'] as const).flatMap((tier) => {
    const pick = products.find((product) => product.tier === tier)
    return pick ? [pick] : []
  })
}

export function CareProducts({
  routine,
  machine,
}: {
  routine: readonly CareStep[]
  machine: Machine
}) {
  return (
    <section className="flex flex-col gap-4 border-t pt-4">
      <h4 className="font-medium">Products and how often</h4>
      {routine.map((step) => (
        <div key={careStepLabel(step)} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4">
          <span className="flex flex-col gap-0.5">
            <span className="text-muted-foreground">{careStepLabel(step)}</span>
            <span className="text-xs text-muted-foreground">{capitalize(step.often)}</span>
          </span>
          <div className="flex flex-col gap-2.5">
            {'need' in step &&
              topPicks(step.need, machine).map((product) => (
                <ProductEntry key={productName(product)} product={product} />
              ))}
          </div>
        </div>
      ))}
    </section>
  )
}
