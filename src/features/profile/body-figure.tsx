import type { BodyStats } from '#shared/model/schema.ts'
import type { GarmentProfile } from '#shared/stylist/garment.ts'
import { familyHex } from '@/common/colors'

export type FigureOutfit = {
  top?: GarmentProfile
  layer?: GarmentProfile
  bottom?: GarmentProfile
  shoes?: GarmentProfile
}

type Measures = {
  heightCm: number
  shoulderIn: number
  shouldersAroundIn?: number
  chestIn: number
  waistIn: number
  lowWaistIn: number
  hipsIn: number
  neckIn: number
  armIn: number
  forearmIn: number
  thighIn: number
  calfIn: number
  inseamIn: number
  bodyFatPct: number
}

export const withTypical = (body: BodyStats): Measures => {
  const heightCm = body.heightCm ?? 175
  const chestIn = body.chestIn ?? 39
  const waistIn = body.waistIn ?? 34
  const armIn = body.armRelaxedIn ?? (body.armIn ? body.armIn * 0.9 : chestIn * 0.33)
  return {
    heightCm,
    shoulderIn: body.shoulderIn ?? 18,
    shouldersAroundIn: body.shouldersAroundIn,
    chestIn,
    waistIn,
    lowWaistIn: body.lowWaistIn ?? waistIn * 0.97,
    hipsIn: body.hipsIn ?? 38.5,
    neckIn: body.neckIn ?? 15.5,
    armIn,
    forearmIn: body.forearmRelaxedIn ?? body.forearmIn ?? armIn * 0.82,
    thighIn: body.thighIn ?? 22,
    calfIn: body.calfIn ?? 14.5,
    inseamIn: body.inseamIn ?? (heightCm * 0.45) / 2.54,
    bodyFatPct: body.bodyFatPct ?? 18,
  }
}

type Point = readonly [number, number]

const SCALE = 2.8
const GROUND = 650
const CX = 150
const WIDTH = 300
const TOP = 100
const HEIGHT = 570

const pathOf = (points: readonly Point[]) =>
  `M ${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')} Z`

function curveThrough(at: (index: number) => Point, segments: number): string {
  const [startX, startY] = at(0)
  let path = `M ${startX.toFixed(1)} ${startY.toFixed(1)}`
  for (let index = 0; index < segments; index++) {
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
  return path
}

function smoothPath(points: readonly Point[]): string {
  const count = points.length
  return `${curveThrough((index) => points[(index + count) % count] ?? [0, 0], count)} Z`
}

function openPath(points: readonly Point[]): string {
  const last = points.length - 1
  return curveThrough((index) => points[Math.min(Math.max(index, 0), last)] ?? [0, 0], last)
}

const flip = ([x, y]: Point): Point => [2 * CX - x, y]
const mirror = (points: readonly Point[]): Point[] => [...points].reverse().map(flip)
const sided = (points: readonly Point[], side: 1 | -1) => (side === 1 ? points : points.map(flip))

function geometry(m: Measures) {
  const px = (inches: number) => inches * 2.54 * SCALE
  const half = (inches: number) => px(inches) / 2
  const height = m.heightCm * SCALE
  const top = GROUND - height
  const y = (fraction: number) => top + fraction * height

  const headHeight = height * 0.13
  const headHalf = height * 0.046
  const neck = half(m.neckIn / Math.PI) * 1.05
  const acromion = half(m.shoulderIn)
  const shoulder = half(
    Math.max(m.shoulderIn + 1.2, m.shouldersAroundIn ? m.shouldersAroundIn / 2.75 : 0),
  )
  const chest = half(m.chestIn / 2.9)
  const waist = half(m.waistIn / 3)
  const lowWaist = half(m.lowWaistIn / 3)
  const hips = half(m.hipsIn / 2.95)
  const thigh = half(m.thighIn / Math.PI) * 0.92
  const knee = thigh * 0.6
  const calf = Math.min(thigh * 0.95, half(m.calfIn / Math.PI) * 0.95)
  const ankle = calf * 0.45
  const upperArm = half(m.armIn / Math.PI)
  const forearm = half(m.forearmIn / Math.PI)
  const wrist = forearm * 0.62

  const crotchY = GROUND - px(m.inseamIn)
  const ankleY = y(0.955)
  const levels = {
    neck: y(0.155),
    shoulder: y(0.185),
    armpit: y(0.255),
    elbow: y(0.385),
    waist: y(0.405),
    pelvis: y(0.44),
    hip: y(0.48),
    wrist: y(0.505),
    hand: y(0.565),
    crotch: crotchY,
    knee: crotchY + (ankleY - crotchY) * 0.47,
    calf: crotchY + (ankleY - crotchY) * 0.64,
    ankle: ankleY,
  }
  const legX = CX + thigh * 0.88

  const armStart: Point = [CX + shoulder - upperArm * 0.95, y(0.21)]
  const wristX = Math.max(armStart[0], CX + Math.max(hips, lowWaist) + wrist + 3)
  const along = (at: number): number => armStart[0] + (wristX - armStart[0]) * at
  const level = (at: number) => armStart[1] + (levels.wrist - armStart[1]) * at
  const elbowAt = (levels.elbow - armStart[1]) / (levels.wrist - armStart[1])
  const armOuter: Point[] = [
    [CX + acromion, levels.shoulder - 1],
    [CX + shoulder, y(0.205)],
    [along(0.25) + upperArm, level(0.25)],
    [along(elbowAt) + upperArm * 0.72, levels.elbow],
    [along(elbowAt + 0.14) + forearm, level(elbowAt + 0.14)],
    [wristX + wrist, levels.wrist],
  ]
  const armInner: Point[] = [
    [CX + chest - 3, levels.armpit + 4],
    [along(0.32) - upperArm * 0.9, level(0.32)],
    [along(elbowAt) - upperArm * 0.68, levels.elbow],
    [along(elbowAt + 0.14) - forearm * 0.95, level(elbowAt + 0.14)],
    [wristX - wrist, levels.wrist],
  ]
  return {
    height,
    top,
    y,
    headHeight,
    headHalf,
    neck,
    acromion,
    shoulder,
    chest,
    waist,
    lowWaist,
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
    bodyFatPct: m.bodyFatPct,
  }
}

type Geometry = ReturnType<typeof geometry>

function headOutline(g: Geometry): string {
  const { top, headHeight: h, headHalf: w } = g
  const right: Point[] = [
    [CX + w * 0.72, top + h * 0.05],
    [CX + w, top + h * 0.3],
    [CX + w * 0.96, top + h * 0.56],
    [CX + w * 0.8, top + h * 0.78],
    [CX + w * 0.44, top + h * 0.95],
  ]
  return smoothPath([[CX, top], ...right, [CX, top + h], ...mirror(right)])
}

function neckOutline(g: Geometry): string {
  const from = g.top + g.headHeight * 0.78
  return pathOf([
    [CX - g.neck, from],
    [CX + g.neck, from],
    [CX + g.neck * 1.05, g.levels.neck + 4],
    [CX - g.neck * 1.05, g.levels.neck + 4],
  ])
}

function torsoSide(g: Geometry): Point[] {
  const { levels, height } = g
  return [
    [CX + g.neck, levels.neck],
    [CX + g.neck + (g.acromion - g.neck) * 0.5, levels.neck + height * 0.013],
    [CX + g.acromion, levels.shoulder],
    [CX + g.shoulder * 0.97, g.y(0.205)],
    [CX + g.chest, levels.armpit],
    [CX + g.chest * 0.99, g.y(0.29)],
    [CX + (g.chest + g.waist) / 2, g.y(0.35)],
    [CX + g.waist, levels.waist],
    [CX + g.lowWaist, levels.pelvis],
    [CX + g.hips, levels.hip],
  ]
}

function torsoOutline(g: Geometry): string {
  const right: Point[] = [
    ...torsoSide(g),
    [CX + g.hips * 0.95, g.levels.crotch - g.height * 0.01],
    [CX, g.levels.crotch + 2],
  ]
  return smoothPath([...right, ...mirror(right.slice(0, -1))])
}

function legOutline(g: Geometry, side: 1 | -1): string {
  const { levels, height, legX } = g
  const points: Point[] = [
    [CX + g.hips * 0.98, levels.hip],
    [legX + g.thigh, levels.crotch + height * 0.03],
    [legX + g.knee * 1.12, levels.knee - height * 0.035],
    [legX + g.knee, levels.knee],
    [legX + g.calf, levels.calf],
    [legX + g.ankle * 1.05, levels.ankle],
    [legX + g.ankle + 2, GROUND - 2],
    [legX - g.ankle - 7, GROUND - 1],
    [legX - g.ankle, levels.ankle],
    [legX - g.calf * 0.78, levels.calf + height * 0.01],
    [legX - g.knee * 0.95, levels.knee],
    [legX - g.thigh * 0.9, levels.crotch + height * 0.03],
    [CX + 1, levels.crotch + 1],
    [CX + g.hips * 0.5, levels.hip - height * 0.01],
  ]
  return smoothPath(sided(points, side))
}

function armOutline(g: Geometry, side: 1 | -1): string {
  const hand: Point[] = [
    [g.wristX + g.wrist * 1.25, g.y(0.535)],
    [g.wristX + g.wrist * 0.2, g.levels.hand],
    [g.wristX - g.wrist * 1.1, g.y(0.535)],
  ]
  return smoothPath(sided([...g.armOuter, ...hand, ...[...g.armInner].reverse()], side))
}

function definitionLines(g: Geometry): string[] {
  const { y, chest, waist, lowWaist } = g
  const pec = (side: 1 | -1) =>
    `M ${CX + side * chest * 0.78} ${y(0.275)} Q ${CX + side * chest * 0.4} ${y(0.318)} ${CX + side * 2} ${y(0.302)}`
  const delt = (side: 1 | -1) =>
    `M ${CX + side * (g.acromion - 2)} ${y(0.19)} Q ${CX + side * g.shoulder * 0.9} ${y(0.24)} ${CX + side * chest * 0.95} ${y(0.255)}`
  const abs = [0.335, 0.36, 0.385].map(
    (at) => `M ${CX - waist * 0.4} ${y(at)} Q ${CX} ${y(at) + 3} ${CX + waist * 0.4} ${y(at)}`,
  )
  const vee = (side: 1 | -1) =>
    `M ${CX + side * lowWaist * 0.85} ${y(0.425)} Q ${CX + side * lowWaist * 0.62} ${y(0.455)} ${CX + side * lowWaist * 0.4} ${y(0.475)}`
  return [
    pec(1),
    pec(-1),
    delt(1),
    delt(-1),
    `M ${CX} ${y(0.31)} L ${CX} ${y(0.395)}`,
    ...abs,
    vee(1),
    vee(-1),
  ]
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
  const dropped = garment.item.fit === 'oversized' ? g.upperArm * 0.5 : 0
  const neckDip =
    garment.neckline === 'crew' || garment.neckline === 'band' ? g.height * 0.014 : g.height * 0.055
  const drape = garment.item.fit === 'slim' ? 0.05 : garment.item.fit === 'relaxed' ? 0.35 : 0.15
  const waistWidth = boxy
    ? Math.max(g.chest, g.waist) + ease
    : g.waist + ease + Math.max(0, g.chest - g.waist) * drape
  const hemWidth = boxy
    ? Math.max(g.chest, g.waist) + ease
    : Math.max(waistWidth, g.hips * 0.9 + ease * 0.5)
  const right: Point[] = [
    [CX + g.neck + 3, g.levels.neck - 2],
    [CX + g.acromion * 0.8, g.levels.shoulder - g.height * 0.004],
    [CX + g.shoulder * 0.98 + dropped, g.levels.shoulder + g.height * 0.015],
    [CX + g.chest + ease, g.levels.armpit],
    [CX + (boxy ? waistWidth : (g.chest + ease + waistWidth) / 2), g.y(0.34)],
    [CX + waistWidth, g.levels.waist],
    [CX + hemWidth, hemY],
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
  return smoothPath(sided([...right, [CX + gap, hemY], [CX + gap * 0.55, neckY]], side))
}

function sleeveOutline(g: Geometry, garment: GarmentProfile, side: 1 | -1): string | undefined {
  if (garment.item.sleeve === 'sleeveless') return undefined
  const ease = easeOf(garment) * 0.6
  const full = garment.item.sleeve === 'full' || garment.slot === 'layer'
  const outer = g.armOuter
    .slice(0, full ? g.armOuter.length : 3)
    .map(([x, py]): Point => [x + ease, py])
  const inner = g.armInner
    .slice(0, full ? g.armInner.length : 2)
    .map(([x, py]): Point => [x - ease * 0.5, py])
  return smoothPath(sided([...outer, ...[...inner].reverse()], side))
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
  const right: Point[] = [
    [CX + g.lowWaist + 3, g.levels.pelvis],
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
  const width = g.ankle + 6
  const points: Point[] = [
    [g.legX - width - 2, GROUND],
    [g.legX - width, GROUND - 7],
    [g.legX - g.ankle, g.levels.ankle + 6],
    [g.legX + g.ankle, g.levels.ankle + 6],
    [g.legX + width, GROUND - 7],
    [g.legX + width, GROUND],
  ]
  return smoothPath(sided(points, side))
}

const bodyShapes = (g: Geometry) => [
  headOutline(g),
  neckOutline(g),
  armOutline(g, 1),
  armOutline(g, -1),
  legOutline(g, 1),
  legOutline(g, -1),
  torsoOutline(g),
]

function GhostTorso({ body }: { body: BodyStats }) {
  const side = torsoSide(geometry(withTypical(body)))
  return (
    <g
      fill="none"
      stroke="var(--color-foreground)"
      strokeOpacity={0.75}
      strokeWidth={1.4}
      strokeDasharray="5 4"
    >
      <path d={openPath(side)} />
      <path d={openPath(side.map(flip))} />
    </g>
  )
}

const garmentStroke = { stroke: 'var(--color-foreground)', strokeWidth: 0.8, strokeOpacity: 0.55 }

export function BodyFigure({
  body,
  ghost,
  outfit,
  label,
}: {
  body: BodyStats
  ghost?: BodyStats
  outfit?: FigureOutfit
  label: string
}) {
  const g = geometry(withTypical(body))
  const shapes = bodyShapes(g)
  const definition = Math.min(1, Math.max(0, (22 - g.bodyFatPct) / 9)) * 0.4
  const top = outfit?.top
  const layer = outfit?.layer
  const bottom = outfit?.bottom
  const shoes = outfit?.shoes
  return (
    <svg
      viewBox={`0 ${TOP} ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
      className="h-full w-full"
    >
      <line
        x1={20}
        x2={WIDTH - 20}
        y1={GROUND + 1}
        y2={GROUND + 1}
        stroke="var(--color-border)"
        strokeWidth={1}
      />
      <g fill="none" stroke="var(--color-ring)" strokeWidth={1.6} strokeLinejoin="round">
        {shapes.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </g>
      <g fill="var(--figure-fill)">
        {shapes.map((d, index) => (
          <path key={index} d={d} />
        ))}
      </g>
      <g
        fill="none"
        stroke="var(--color-foreground)"
        strokeWidth={0.7}
        strokeLinecap="round"
        strokeOpacity={0.18}
      >
        <path
          d={`M ${CX - g.neck} ${g.levels.neck + 6} L ${CX - g.acromion * 0.85} ${g.levels.neck + g.height * 0.012} M ${CX + g.neck} ${g.levels.neck + 6} L ${CX + g.acromion * 0.85} ${g.levels.neck + g.height * 0.012}`}
        />
      </g>
      {definition > 0 && (
        <g
          fill="none"
          stroke="var(--color-foreground)"
          strokeWidth={0.8}
          strokeLinecap="round"
          strokeOpacity={definition}
        >
          {definitionLines(g).map((d, index) => (
            <path key={index} d={d} />
          ))}
        </g>
      )}
      {bottom && <path d={bottomOutline(g, bottom)} fill={colourOf(bottom)} {...garmentStroke} />}
      {top && (
        <g fill={colourOf(top)} {...garmentStroke}>
          <path d={topOutline(g, top)} />
          {([1, -1] as const).map((side) => {
            const sleeve = sleeveOutline(g, top, side)
            return sleeve ? <path key={side} d={sleeve} /> : null
          })}
        </g>
      )}
      {layer && (
        <g fill={colourOf(layer)} {...garmentStroke}>
          {([1, -1] as const).map((side) => {
            const sleeve = sleeveOutline(g, layer, side)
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
      {ghost && <GhostTorso body={ghost} />}
    </svg>
  )
}
