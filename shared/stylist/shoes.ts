import type { GarmentProfile } from './garment.ts'

/** Shoes against bottoms: a stylist's pairing rules. Positive is a good match. */
export function shoePairing(
  shoes: GarmentProfile,
  bottom: GarmentProfile,
): { score: number; text: string } | undefined {
  const kind = bottom.bottom
  const jeans = kind === 'jeans'
  const tailored = kind === 'tailored' || kind === 'chinos'
  const easy = kind === 'linen' || kind === 'drawstring' || kind === 'shorts'
  const distressed = /ripped|acid/i.test(`${bottom.item.name} ${bottom.item.productName ?? ''}`)
  switch (shoes.shoe) {
    case 'formal':
      if (tailored) return { score: 0.4, text: 'Formal shoes finish tailored trousers properly' }
      if (jeans && bottom.value <= 0.3 && !distressed)
        return { score: 0.1, text: 'Formal shoes just about dress up dark denim' }
      return { score: -0.6, text: `Formal shoes are too dressy for ${bottom.noun}` }
    case 'loafer':
      if (easy || bottom.legLength === 'ankle')
        return { score: 0.5, text: `Loafers with ${bottom.noun}: the resort classic` }
      if (tailored) return { score: 0.4, text: `Loafers sharpen ${bottom.noun} without a tie` }
      if (distressed) return { score: -0.3, text: 'Loafers fight distressed denim' }
      return { score: 0.15, text: 'Loafers dress the denim up a notch' }
    case 'chelsea':
      if (jeans)
        return {
          score: 0.45,
          text: 'Chelsea boots slide under straight jeans for a long, clean line',
        }
      if (tailored) return { score: 0.3, text: `Chelsea boots keep ${bottom.noun} sleek` }
      return { score: -0.6, text: `Boots are too heavy for ${bottom.noun}` }
    case 'boot':
      if (jeans) return { score: 0.3, text: 'Boots and denim: a natural pair' }
      if (kind === 'shorts' || kind === 'linen' || kind === 'drawstring')
        return { score: -0.7, text: `Boots are too heavy for ${bottom.noun}` }
      return { score: 0, text: 'Boots work with these trousers' }
    case 'chunky':
      if (tailored && kind === 'tailored')
        return { score: -0.5, text: 'Chunky soles fight tailored trousers' }
      if (bottom.leg === 'straight' || bottom.leg === 'relaxed' || kind === 'joggers')
        return { score: 0.3, text: 'Chunky soles balance the straight leg' }
      if (bottom.leg === 'slim')
        return { score: -0.3, text: 'Chunky soles look heavy under a slim leg' }
      return { score: 0.1, text: 'Chunky sneakers keep it street' }
    case 'court':
    case 'suede-sneaker':
    case 'sneaker':
      if (kind === 'tailored') {
        return shoes.shoe === 'sneaker'
          ? { score: -0.3, text: 'Sporty sneakers fight tailored trousers' }
          : { score: 0.1, text: 'Clean sneakers dress wool trousers down on purpose' }
      }
      return {
        score: shoes.shoe === 'suede-sneaker' ? 0.3 : 0.25,
        text:
          shoes.shoe === 'suede-sneaker'
            ? `Suede sneakers soften ${bottom.noun}`
            : `Clean sneakers keep ${bottom.noun} easy`,
      }
    case 'sandal':
      if (easy) return { score: 0.4, text: `Sandals with ${bottom.noun}: easy and cool` }
      return {
        score: kind === 'tailored' ? -0.8 : -0.3,
        text: `Sandals look off with ${bottom.noun}`,
      }
    default:
      return undefined
  }
}
