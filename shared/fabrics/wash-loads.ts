/**
 * Wash day: what's in the wash, sorted into machine loads the way a careful person sorts a
 * hamper. Darks stay apart from lights so colours don't run, and each shade splits by how hard the
 * cloth can be washed: everyday cottons and denim, gentle-cycle cloth (linen, seersucker, rib),
 * hand-wash cloth (knits, viscose, satin) and activewear (its own wash, so synthetics don't hold
 * odour or pick up lint). A load runs at its gentlest member's settings (the lowest spin and the
 * coolest water), which never harms the sturdier pieces in it. Cloth that never goes in water
 * (leather, suede, suiting) gets its own card per textile, and pieces whose cloth can't be read are
 * left to their care label.
 *
 * Pure and deterministic, like the rest of shared/: the same pieces and machine give the same loads.
 */
import type { Category, Item } from '../model/schema.ts'
import { garmentProfile } from '../stylist/garment.ts'
import type { CareNeed, FabricCare, Machine, MachineSettings } from './care.ts'
import { careNeeds, TEXTILE_CARE } from './care.ts'
import { fabricOf } from './read-fabric.ts'
import type { Textile } from './taxonomy.ts'

export type Shade = 'darks' | 'lights'

export type LoadClass = 'everyday' | 'gentle' | 'hand' | 'activewear'

/** At or above this perceived lightness a piece washes with the lights. */
const LIGHT_FROM = 0.6

export type LoadFabric = { textile: Textile; items: Item[] }

export type MachineLoad = {
  kind: 'machine'
  key: string
  shade: Shade
  loadClass: LoadClass
  settings: MachineSettings
  /** The soak, when every cloth in the load agrees on it. */
  soak?: string
  /** Most pieces first. */
  fabrics: LoadFabric[]
  items: Item[]
  /** The wash product the load calls for: the most specific need any of its cloths has. */
  need: CareNeed
}

export type WashLoad =
  | MachineLoad
  | { kind: 'specialist'; key: string; textile: Textile; items: Item[]; need?: CareNeed }
  | { kind: 'unknown'; key: string; items: Item[] }

/** Activewear and delicates washes beat the everyday detergent when any cloth asks for them. */
const WASH_NEEDS: readonly CareNeed[] = ['activewear', 'delicates', 'detergent']

const CLASS_ORDER: readonly LoadClass[] = ['everyday', 'gentle', 'hand', 'activewear']

const shadeOf = (item: Item, category: Category | undefined): Shade =>
  garmentProfile(item, category).value >= LIGHT_FROM ? 'lights' : 'darks'

function classOf(care: FabricCare): LoadClass {
  if (careNeeds(care).includes('activewear')) return 'activewear'
  if (care.level === 'hand') return 'hand'
  if (care.level === 'gentle') return 'gentle'
  return 'everyday'
}

const SPIN_WORDS: Record<string, number> = { no: 0, low: 1, medium: 2, high: 3 }

/** Orders spins from gentlest: front loaders give rpm, top loaders a word. */
function spinRank(spin: string): number {
  const rpm = /(\d+)\s*rpm/.exec(spin)?.[1]
  if (rpm) return Number(rpm)
  return SPIN_WORDS[spin.split(' ')[0]?.toLowerCase() ?? ''] ?? 2
}

/** Water in °C; cold tap water (every top-load setting) counts as the coolest. */
const waterRank = (water: string) => Number(/(\d+)\s*°C/.exec(water)?.[1] ?? 0)

/** The gentlest settings across the load's cloths: the lowest spin, the coolest water, and the
 * programme most of the pieces needing that spin would run on. */
function gentlest(fabrics: readonly LoadFabric[], machine: Machine): MachineSettings {
  const all = fabrics.flatMap(({ textile, items }) => {
    const settings = TEXTILE_CARE[textile].method?.[machine]
    return settings ? [{ settings, pieces: items.length }] : []
  })
  const [first] = all
  if (!first) throw new Error('A machine load has no machine settings')
  const lowestSpin = Math.min(...all.map(({ settings }) => spinRank(settings.spin)))
  const piecesPerCycle = new Map<string, number>()
  for (const { settings, pieces } of all) {
    if (spinRank(settings.spin) !== lowestSpin) continue
    piecesPerCycle.set(settings.cycle, (piecesPerCycle.get(settings.cycle) ?? 0) + pieces)
  }
  const [cycle] = [...piecesPerCycle].reduce((best, next) => (next[1] > best[1] ? next : best))
  const spin = all.find(({ settings }) => spinRank(settings.spin) === lowestSpin) ?? first
  const water = all.reduce((best, next) =>
    waterRank(next.settings.water) < waterRank(best.settings.water) ? next : best,
  )
  return { cycle, water: water.settings.water, spin: spin.settings.spin }
}

export function planLoads(
  items: readonly Item[],
  categoryOf: (item: Item) => Category | undefined,
  machine: Machine,
): WashLoad[] {
  const groups = new Map<string, { shade: Shade; loadClass: LoadClass; items: Item[] }>()
  const specialist = new Map<Textile, Extract<WashLoad, { kind: 'specialist' }>>()
  const unknown: Item[] = []
  const textileOf = new Map<string, Textile>()

  for (const item of items) {
    const category = categoryOf(item)
    const textile = fabricOf(item, category)?.textile
    if (!textile) {
      unknown.push(item)
      continue
    }
    const care = TEXTILE_CARE[textile]
    if (!care.method) {
      const entry = specialist.get(textile) ?? {
        kind: 'specialist',
        key: `specialist-${textile}`,
        textile,
        items: [],
        need: careNeeds(care)[0],
      }
      entry.items.push(item)
      specialist.set(textile, entry)
      continue
    }
    textileOf.set(item.id, textile)
    const shade = shadeOf(item, category)
    const loadClass = classOf(care)
    const key = `${shade}|${loadClass}`
    const group = groups.get(key) ?? { shade, loadClass, items: [] }
    group.items.push(item)
    groups.set(key, group)
  }

  const loads: MachineLoad[] = [...groups.entries()].map(([key, group]) => {
    const fabrics: LoadFabric[] = []
    for (const item of group.items) {
      const textile = textileOf.get(item.id)
      if (!textile) continue
      const fabric = fabrics.find((entry) => entry.textile === textile)
      if (fabric) fabric.items.push(item)
      else fabrics.push({ textile, items: [item] })
    }
    fabrics.sort((a, b) => b.items.length - a.items.length)
    const soaks = new Set(fabrics.map(({ textile }) => TEXTILE_CARE[textile].method?.soak))
    const needs = new Set(fabrics.flatMap(({ textile }) => careNeeds(TEXTILE_CARE[textile])))
    return {
      kind: 'machine',
      key,
      shade: group.shade,
      loadClass: group.loadClass,
      settings: gentlest(fabrics, machine),
      soak: soaks.size === 1 ? [...soaks][0] : undefined,
      fabrics,
      items: group.items,
      need: WASH_NEEDS.find((need) => needs.has(need)) ?? 'detergent',
    }
  })
  loads.sort(
    (a, b) =>
      CLASS_ORDER.indexOf(a.loadClass) - CLASS_ORDER.indexOf(b.loadClass) ||
      a.shade.localeCompare(b.shade),
  )
  const handled = [...specialist.values()].sort((a, b) => b.items.length - a.items.length)
  return [
    ...loads,
    ...handled,
    ...(unknown.length > 0 ? [{ kind: 'unknown' as const, key: 'unknown', items: unknown }] : []),
  ]
}
