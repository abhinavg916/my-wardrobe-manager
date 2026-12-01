/**
 * The owner's styling brief as tips to recall on the Stylist page. These are the same rules the
 * stylist scores every look on (stylist/scoring.ts, stylist/shoes.ts and the fabric map), in
 * plain words: keep them in step when either changes. The cloth lists are read off the fabric
 * map's body effects, so they follow it automatically.
 *
 * Aims only: the owner's measurements and goals live in their profile (My profile).
 */
import type { Textile } from '../fabrics/taxonomy.ts'
import { TEXTILES, TEXTILE_TRAITS } from '../fabrics/taxonomy.ts'

export type BriefArea = {
  id: string
  /** The part of the look: "Shoulders". */
  area: string
  /** What every look aims for there. */
  aim: string
  wear: readonly string[]
  skip: readonly string[]
}

export const STYLE_BRIEF: readonly BriefArea[] = [
  {
    id: 'shoulders',
    area: 'Shoulders',
    aim: 'Build the shoulder line',
    wear: [
      'Collars that stand: Oxford button-downs, camp and open collars',
      'Structured cloth: twill, denim, leather',
      'Boxy cuts and open overshirts',
    ],
    skip: ['Dropped shoulder seams and oversized tees', 'Limp, thin cloth on its own'],
  },
  {
    id: 'chest',
    area: 'Chest',
    aim: 'Keep the chest clean',
    wear: [
      'Cloth with body: Oxford, piqué, waffle, open knit',
      'A heavier tee, or an open shirt over it',
      'Vertical stripes up top',
    ],
    skip: ['Thin, clingy jersey on its own', 'Rib knit, and dry-fit outside the gym'],
  },
  {
    id: 'waist',
    area: 'Waist',
    aim: 'Skim the waist',
    wear: [
      'Regular cuts with a little ease',
      'Hems that stop at the hip, worn untucked',
      'Top and trousers close in tone',
    ],
    skip: [
      'Banded or ribbed hems that gather at the waist',
      'A hard colour break there, like a dark top over light trousers',
    ],
  },
  {
    id: 'legs',
    area: 'Legs',
    aim: 'Lengthen the leg',
    wear: [
      'Straight or regular legs, mid or high rise',
      'Ankle-length hems that show the shoe',
      'Tops that sit short rather than long',
    ],
    skip: ['Slim legs, cuffed joggers and bulky cargo pockets', 'Shine or leather below the waist'],
  },
  {
    id: 'footwear',
    area: 'Footwear',
    aim: 'Finish the leg line',
    wear: [
      'Shoes close in tone to the trousers, so the leg reads long',
      'Loafers with linen, drawstrings and shorts: the resort classic',
      'Chelsea boots or chunky soles under straight jeans',
    ],
    skip: [
      'Brown shoes under black trousers',
      'Sporty sneakers with tailored trousers, loafers with ripped denim',
    ],
  },
  {
    id: 'mood',
    area: 'Mood',
    aim: 'Relaxed, not formal',
    wear: [
      'Resort over office: linen, seersucker and open knit in the heat',
      'Cloth that suits the season, so you stay comfortable',
      'One pattern and one accent colour per look at most',
    ],
    skip: ['Suiting outside events', 'Gym fabrics on the street'],
  },
]

export type ClothTip = { textile: Textile; label: string; text: string }

/**
 * The cloths that work best and worst on the owner's build, worn on top or below. The best are
 * kept to casual and smart cloth (dress level 3 or less), since the brief is relaxed, not formal.
 */
export function clothTips(where: 'upper' | 'lower', count = 4) {
  const rated = TEXTILES.flatMap((textile): (ClothTip & { score: number; dress: number })[] => {
    const traits = TEXTILE_TRAITS[textile]
    const effect = where === 'upper' ? traits.upper : traits.lower
    return effect
      ? [
          {
            textile,
            label: traits.label,
            text: effect.text,
            score: effect.score,
            dress: traits.dress,
          },
        ]
      : []
  })
  const strip = ({ textile, label, text }: ClothTip) => ({ textile, label, text })
  return {
    best: [...rated]
      .filter((tip) => tip.score > 0 && tip.dress <= 3)
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
      .map(strip),
    worst: [...rated]
      .filter((tip) => tip.score < 0)
      .sort((a, b) => a.score - b.score)
      .slice(0, count)
      .map(strip),
  }
}
