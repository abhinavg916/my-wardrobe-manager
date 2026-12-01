/** Per-piece measures shared by the look, trip and wardrobe scores, each 0..1. */
import type { Textile } from '../fabrics/taxonomy.ts'
import { TEXTILE_TRAITS } from '../fabrics/taxonomy.ts'
import type { GarmentProfile } from '../stylist/garment.ts'

/** 0..1 per piece: tier and fibre content. */
export function pieceQuality(p: GarmentProfile): number {
  const tier = p.item.tier === 'premium' ? 1 : p.item.tier === 'comfort' ? 0.8 : 0.6
  const fabric = p.fabric
  let fibre = 0.6
  if (fabric?.known) {
    const faux =
      fabric.blend === 'synthetic' && (fabric.textile === 'leather' || fabric.textile === 'suede')
    fibre = faux
      ? 0.4
      : fabric.textile === 'performance' || fabric.textile === 'shell'
        ? 0.8
        : {
            pure: 1,
            'natural-blend': 1,
            stretch: 0.85,
            hide: 1,
            cellulosic: 0.65,
            'natural-synthetic': 0.55,
            synthetic: 0.35,
          }[fabric.blend]
  }
  return (tier + fibre) / 2
}

export const breathability = (p: GarmentProfile) =>
  p.fabric ? TEXTILE_TRAITS[p.fabric.textile].breathability : p.breathable

/** How much looking after a cloth needs away from home (ironing, steaming, keeping dry). */
const CARE: Partial<Record<Textile, number>> = {
  suede: 1,
  suiting: 1,
  satin: 0.8,
  'fine-knit': 0.6,
  linen: 0.5,
  'open-knit': 0.4,
  fluid: 0.4,
}
export const careOf = (p: GarmentProfile) =>
  p.fabric?.textile === 'leather'
    ? p.fabric.blend === 'hide'
      ? 0.6
      : 0.1
    : p.fabric
      ? (CARE[p.fabric.textile] ?? 0)
      : 0
