import type { Color, ColorFamily } from '#shared/model/schema.ts'
import { cn } from '@/lib/utils'
import { colorFamilyLabels } from './labels'

export const familyHex: Record<ColorFamily, string> = {
  black: '#1c1c1e',
  grey: '#8c8d8f',
  white: '#f7f6f2',
  cream: '#ede6d6',
  beige: '#cbb99b',
  brown: '#6b4a33',
  navy: '#1f2a44',
  blue: '#3d6fb4',
  green: '#3f7d4e',
  olive: '#5f5f3f',
  red: '#b8322c',
  pink: '#e28aa6',
  orange: '#e07a2e',
  yellow: '#e8c547',
  purple: '#6e4a8e',
  multi: '#999999',
}

const multiGradient =
  'conic-gradient(from 45deg, #e07a2e, #e8c547, #3f7d4e, #3d6fb4, #6e4a8e, #b8322c, #e07a2e)'

type Swatchable = Pick<Color, 'family' | 'hex'>

export function swatchBackground(color: Swatchable) {
  if (color.hex) return color.hex
  return color.family === 'multi' ? multiGradient : familyHex[color.family]
}

export function colorLabel(color: Pick<Color, 'family' | 'name'>) {
  return color.name ?? colorFamilyLabels[color.family]
}

type SwatchProps = {
  color: Swatchable
  size?: number
  className?: string
  title?: string
}

export function Swatch({ color, size = 14, className, title }: SwatchProps) {
  return (
    <span
      title={title}
      className={cn(
        'inline-block shrink-0 rounded-full ring-1 ring-foreground/15 ring-inset',
        className,
      )}
      style={{ width: size, height: size, background: swatchBackground(color) }}
    />
  )
}

export function ColorDots({ colors, max = 4 }: { colors: readonly Color[]; max?: number }) {
  if (colors.length === 0) return null
  const shown = colors.slice(0, max)
  return (
    <span className="flex shrink-0 items-center gap-1 pt-0.5">
      {shown.map((color, index) => (
        <Swatch
          key={`${color.family}-${index}`}
          color={color}
          size={10}
          title={colorLabel(color)}
        />
      ))}
      {colors.length > max && (
        <span className="text-xs text-muted-foreground">+{colors.length - max}</span>
      )}
    </span>
  )
}
