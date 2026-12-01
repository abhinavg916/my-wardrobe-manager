import type { BodyStats } from '#shared/model/schema.ts'
import type { GarmentProfile } from '#shared/stylist/garment.ts'
import { familyHex } from '@/common/colors'

export type FigureOutfit = {
  top?: GarmentProfile
  layer?: GarmentProfile
  bottom?: GarmentProfile
  shoes?: GarmentProfile
}

type Measures = Required<
  Pick<
    BodyStats,
    | 'heightCm'
    | 'shoulderIn'
    | 'chestIn'
    | 'waistIn'
    | 'hipsIn'
    | 'neckIn'
    | 'thighIn'
    | 'armIn'
    | 'calfIn'
    | 'inseamIn'
    | 'bodyFatPct'
  >
>

export const TYPICAL_BODY: Measures = {
  heightCm: 175,
  shoulderIn: 18,
  chestIn: 39,
  waistIn: 34,
  hipsIn: 38.5,
  neckIn: 15.5,
  thighIn: 22,
  armIn: 13,
  calfIn: 14.5,
  inseamIn: 31,
  bodyFatPct: 18,
}

export const withTypical = (body: BodyStats): Measures => ({
  heightCm: body.heightCm ?? TYPICAL_BODY.heightCm,
  shoulderIn: body.shoulderIn ?? TYPICAL_BODY.shoulderIn,
  chestIn: body.chestIn ?? TYPICAL_BODY.chestIn,
  waistIn: body.waistIn ?? TYPICAL_BODY.waistIn,
  hipsIn: body.hipsIn ?? TYPICAL_BODY.hipsIn,
  neckIn: body.neckIn ?? TYPICAL_BODY.neckIn,
  thighIn: body.thighIn ?? TYPICAL_BODY.thighIn,
  armIn: body.armIn ?? (body.chestIn ? body.chestIn * 0.33 : TYPICAL_BODY.armIn),
  calfIn: body.calfIn ?? (body.thighIn ? body.thighIn * 0.66 : TYPICAL_BODY.calfIn),
  inseamIn: body.inseamIn ?? TYPICAL_BODY.inseamIn,
  bodyFatPct: body.bodyFatPct ?? TYPICAL_BODY.bodyFatPct,
})

const CM_PER_INCH = 2.54

type Point = readonly [number, number]

const SCALE = 2.8
const GROUND = 650
const CX = 150
const WIDTH = 300
const HEIGHT = 670

function smoothPath(points: readonly Point[]): string {
  const count = points.length
  const at = (index: number) => points[(index + count) % count] ?? [0, 0]
  const [startX, startY] = at(0)
  let path = `M ${startX.toFixed(1)} ${startY.toFixed(1)}`
  for (let index = 0; index < count; index++) {
    const [x0, y0] = at(index - 1)
    const [x1, y1] = at(index)
    const [x2, y2] = at(index + 1)
    const [x3, y3] = at(index + 2)
    const c1x = x1 + (x2 - x0) / 6
    const c1y = y1 + (y2 - y0) / 6
    const c2x = x2 - (x3 - x1) / 6
    const c2y = y2 - (y3 - y1) / 6
    path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
  }
  return `${path} Z`
}

const mirror = (points: readonly Point[]): Point[] =>
  [...points].reverse().map(([x, y]) => [2 * CX - x, y] as const)

function geometry(measures: Measures) {
  const height = measures.heightCm * SCALE
  const top = GROUND - height
  const y = (fraction: number) => top + fraction * height
  const half = (inches: number) => (inches * CM_PER_INCH * SCALE) / 2
  const softness = 1 + (measures.bodyFatPct - 15) / 120

  const headRy = height * 0.0625
  const headRx = headRy * 0.76
  const neck = half(measures.neckIn / Math.PI)
  const shoulder = half(measures.shoulderIn)
  const chest = half(measures.chestIn / 2.9)
  const waist = half(measures.waistIn / 3)
  const hips = half(measures.hipsIn / 3)
  const thigh = half(measures.thighIn / Math.PI)
  const knee = thigh * 0.62
  const calf = Math.min(thigh * 0.95, half(measures.calfIn / Math.PI))
  const ankle = thigh * 0.36
  const upperArm = half(measures.armIn / Math.PI) * softness
  const wrist = upperArm * 0.55

  const crotchY = GROUND - measures.inseamIn * CM_PER_INCH * SCALE
  const ankleY = y(0.955)
  const levels = {
    neck: y(0.155),
    shoulder: y(0.185),
    armpit: y(0.255),
    elbow: y(0.385),
    waist: y(0.405),
    hip: y(0.48),
    wrist: y(0.505),
    hand: y(0.565),
    crotch: crotchY,
    knee: crotchY + (ankleY - crotchY) * 0.47,
    calf: crotchY + (ankleY - crotchY) * 0.65,
    ankle: ankleY,
  }
  const legX = CX + Math.max(thigh + 1, hips - thigh)
  const wristX = Math.max(
    CX + Math.max(hips, waist) + upperArm * 0.95,
    CX + shoulder - upperArm * 0.4,
  )
  const armStart: Point = [CX + shoulder - upperArm * 0.35, levels.shoulder + height * 0.01]
  const armEnd: Point = [wristX, levels.wrist]
  const along = (t: number): Point => [
    armStart[0] + (armEnd[0] - armStart[0]) * t,
    armStart[1] + (armEnd[1] - armStart[1]) * t,
  ]
  const radius = (t: number) =>
    upperArm + (wrist - upperArm) * t + (t < 0.3 ? upperArm * 0.25 * (1 - t / 0.3) : 0)
  const armOuter: Point[] = [
    [CX + shoulder - 4, levels.shoulder - 2],
    ...[0.12, 0.38, 0.55, 0.78, 1].map((t): Point => {
      const [x, py] = along(t)
      return [x + radius(t), py]
    }),
  ]
  const armInner: Point[] = [
    [CX + chest - 2, levels.armpit + 4],
    ...[0.38, 0.55, 0.78, 1].map((t): Point => {
      const [x, py] = along(t)
      return [x - radius(t), py]
    }),
  ]
  return {
    height,
    top,
    y,
    headRx,
    headRy,
    neck,
    shoulder,
    chest,
    waist,
    hips,
    thigh,
    knee,
    calf,
    ankle,
    upperArm,
    wrist,
    wristX,
    legX,
    levels,
    armOuter,
    armInner,
  }
}

type Geometry = ReturnType<typeof geometry>

function bodyOutline(g: Geometry): string {
  const { levels, legX } = g
  const right: Point[] = [
    [CX + g.neck, levels.neck],
    [CX + g.shoulder * 0.62, levels.shoulder - g.height * 0.006],
    [CX + g.shoulder - 2, levels.shoulder + g.height * 0.012],
    [CX + g.chest, levels.armpit],
    [CX + (g.chest + g.waist) / 2, (levels.armpit + levels.waist) / 2],
    [CX + g.waist, levels.waist],
    [CX + g.hips, levels.hip],
    [legX + g.thigh, levels.crotch + g.height * 0.02],
    [legX + g.knee, levels.knee],
    [legX + g.calf, levels.calf],
    [legX + g.ankle, levels.ankle],
    [legX + g.ankle + 3, GROUND - 3],
    [legX - g.ankle - 5, GROUND - 1],
    [legX - g.ankle, levels.ankle],
    [legX - g.calf * 0.85, levels.calf],
    [legX - g.knee, levels.knee],
    [legX - g.thigh, levels.crotch + g.height * 0.03],
    [CX, levels.crotch],
  ]
  return smoothPath([...right, ...mirror(right.slice(0, -1))])
}

function armOutline(g: Geometry, side: 1 | -1): string {
  const hand: Point[] = [
    [g.wristX + g.wrist + 1, g.y(0.54)],
    [g.wristX, g.levels.hand],
    [g.wristX - g.wrist, g.y(0.54)],
  ]
  const points = [...g.armOuter, ...hand, ...[...g.armInner].reverse()]
  return smoothPath(side === 1 ? points : points.map(([x, py]) => [2 * CX - x, py] as const))
}

const EASE: Record<string, number> = {
  slim: 2,
  regular: 5,
  straight: 5,
  relaxed: 9,
  boxy: 11,
  oversized: 16,
}

const easeOf = (garment: GarmentProfile) => EASE[garment.item.fit ?? 'regular'] ?? 5

const colourOf = (garment: GarmentProfile) => {
  const main = garment.item.colors[0]
  return main?.hex ?? (main ? familyHex[main.family] : familyHex.grey)
}

function topPoints(g: Geometry, garment: GarmentProfile) {
  const ease = easeOf(garment)
  const boxy = garment.item.fit === 'boxy' || garment.item.fit === 'oversized'
  const hemY =
    garment.topLength === 'cropped'
      ? g.levels.waist + g.height * 0.035
      : garment.topLength === 'long' || garment.slot === 'layer'
        ? g.levels.crotch + g.height * 0.03
        : g.levels.hip + g.height * 0.03
  const widest = Math.max(g.chest, g.waist, g.hips * 0.94)
  const dropped = garment.item.fit === 'oversized' ? g.upperArm * 0.5 : 0
  const neckDip =
    garment.neckline === 'crew' || garment.neckline === 'band' ? g.height * 0.014 : g.height * 0.055
  const right: Point[] = [
    [CX + g.neck + 3, g.levels.neck - 2],
    [CX + g.shoulder * 0.62, g.levels.shoulder - g.height * 0.004],
    [CX + g.shoulder + dropped, g.levels.shoulder + g.height * 0.012],
    [CX + g.chest + ease, g.levels.armpit],
    [CX + (boxy ? widest : g.waist) + ease, g.levels.waist],
    [CX + (boxy ? widest : Math.max(g.waist, g.hips * 0.92)) + ease, hemY],
  ]
  return { right, hemY, neckY: g.levels.neck + neckDip }
}

function topOutline(g: Geometry, garment: GarmentProfile): string {
  const { right, neckY } = topPoints(g, garment)
  return smoothPath([...right, ...mirror(right), [CX, neckY]])
}

function panelOutline(g: Geometry, garment: GarmentProfile, side: 1 | -1): string {
  const { right, hemY, neckY } = topPoints(g, garment)
  const gap = g.chest * 0.32
  const points: Point[] = [...right, [CX + gap, hemY], [CX + gap * 0.55, neckY]]
  return smoothPath(side === 1 ? points : points.map(([x, py]) => [2 * CX - x, py] as const))
}

function sleeveOutline(g: Geometry, garment: GarmentProfile, side: 1 | -1): string | undefined {
  if (garment.item.sleeve === 'sleeveless') return undefined
  const ease = easeOf(garment) * 0.6
  const full = garment.item.sleeve === 'full' || garment.slot === 'layer'
  const outerEnd = full ? g.armOuter.length : 3
  const innerEnd = full ? g.armInner.length : 2
  const outer = g.armOuter.slice(0, outerEnd).map(([x, py]) => [x + ease, py] as const)
  const inner = g.armInner.slice(0, innerEnd).map(([x, py]) => [x - ease * 0.5, py] as const)
  const points: Point[] = [...outer, ...[...inner].reverse()]
  return smoothPath(side === 1 ? points : points.map(([x, py]) => [2 * CX - x, py] as const))
}

function bottomOutline(g: Geometry, garment: GarmentProfile): string {
  const ease = easeOf(garment)
  const fit = garment.item.fit ?? 'regular'
  const shorts = garment.bottom === 'shorts'
  const hemY = shorts
    ? g.levels.knee - g.height * 0.025
    : garment.legLength === 'ankle'
      ? g.levels.ankle - g.height * 0.012
      : g.levels.ankle + g.height * 0.01
  const kneeHalf =
    fit === 'slim'
      ? g.knee + ease * 0.6
      : fit === 'relaxed' || fit === 'oversized' || garment.leg === 'wide'
        ? g.thigh * 0.95 + ease
        : Math.max(g.thigh * 0.8, g.knee + ease)
  const hemHalf = shorts
    ? g.thigh * 0.95 + ease
    : fit === 'slim'
      ? g.ankle + ease * 0.8 + 4
      : kneeHalf
  const bandY = g.levels.waist + g.height * 0.02
  const right: Point[] = [
    [CX + g.waist + 3, bandY],
    [CX + g.hips + ease * 0.6, g.levels.hip],
    [g.legX + g.thigh + ease, g.levels.crotch + g.height * 0.03],
    ...(shorts ? [] : ([[g.legX + kneeHalf, g.levels.knee]] as Point[])),
    [g.legX + hemHalf, hemY],
    [g.legX - hemHalf, hemY],
    ...(shorts ? [] : ([[g.legX - kneeHalf, g.levels.knee]] as Point[])),
    [g.legX - g.thigh - ease * 0.3, g.levels.crotch + g.height * 0.035],
    [CX, g.levels.crotch + g.height * 0.012],
  ]
  return smoothPath([...right, ...mirror(right.slice(0, -1))])
}

function shoeOutline(g: Geometry, side: 1 | -1): string {
  const x = side === 1 ? g.legX : 2 * CX - g.legX
  const width = g.ankle + 6
  const points: Point[] = [
    [x - width, GROUND],
    [x - width, GROUND - 7],
    [x - g.ankle, g.levels.ankle + 6],
    [x + g.ankle, g.levels.ankle + 6],
    [x + width, GROUND - 7],
    [x + width, GROUND],
  ]
  return smoothPath(points)
}

const garmentStroke = { stroke: 'var(--color-fg)', strokeWidth: 0.8, strokeOpacity: 0.55 }

export function BodyFigure({
  body,
  outfit,
  label,
}: {
  body: BodyStats
  outfit?: FigureOutfit
  label: string
}) {
  const g = geometry(withTypical(body))
  const top = outfit?.top
  const layer = outfit?.layer
  const bottom = outfit?.bottom
  const shoes = outfit?.shoes
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} className="h-full w-full">
      <line
        x1={20}
        x2={WIDTH - 20}
        y1={GROUND + 1}
        y2={GROUND + 1}
        stroke="var(--color-line)"
        strokeWidth={1}
      />
      <g fill="var(--color-surface-3)" stroke="var(--color-line-strong)" strokeWidth={0.8}>
        <ellipse cx={CX} cy={g.top + g.headRy} rx={g.headRx} ry={g.headRy} />
        <rect
          x={CX - g.neck}
          y={g.top + g.headRy * 1.6}
          width={g.neck * 2}
          height={g.levels.neck - (g.top + g.headRy * 1.6) + 6}
        />
        <path d={armOutline(g, 1)} />
        <path d={armOutline(g, -1)} />
        <path d={bodyOutline(g)} />
      </g>
      {bottom && <path d={bottomOutline(g, bottom)} fill={colourOf(bottom)} {...garmentStroke} />}
      {top && (
        <g fill={colourOf(top)} {...garmentStroke}>
          <path d={topOutline(g, top)} />
          {[1, -1].map((side) => {
            const sleeve = sleeveOutline(g, top, side as 1 | -1)
            return sleeve ? <path key={side} d={sleeve} /> : null
          })}
        </g>
      )}
      {layer && (
        <g fill={colourOf(layer)} {...garmentStroke}>
          {[1, -1].map((side) => {
            const sleeve = sleeveOutline(g, layer, side as 1 | -1)
            return sleeve ? <path key={side} d={sleeve} /> : null
          })}
          <path d={panelOutline(g, layer, 1)} />
          <path d={panelOutline(g, layer, -1)} />
        </g>
      )}
      {shoes && (
        <g fill={colourOf(shoes)} {...garmentStroke}>
          <path d={shoeOutline(g, 1)} />
          <path d={shoeOutline(g, -1)} />
        </g>
      )}
    </svg>
  )
}
