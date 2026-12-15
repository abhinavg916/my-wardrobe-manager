import type { BrandRank, Season } from '#shared/model/schema.ts'
import type { Tone } from '@/components/ui/display'
import { cn } from '@/lib/utils'

export function scoreTone(value: number): Tone {
  if (value >= 8) return 'success'
  if (value >= 6) return 'warning'
  return 'serious'
}

export const rankTones: Record<BrandRank, Tone> = {
  S: 'success',
  'A+': 'info',
  A: 'info',
  'B+': 'neutral',
  B: 'neutral',
  C: 'warning',
  D: 'serious',
  E: 'outline',
}

export const seasonFill: Record<Season, string> = {
  spring: 'var(--season-spring)',
  summer: 'var(--season-summer)',
  monsoon: 'var(--season-monsoon)',
  autumn: 'var(--season-autumn)',
  winter: 'var(--season-winter)',
}

export function SeasonDot({ season, className }: { season: Season; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block size-2 shrink-0 rounded-full', className)}
      style={{ backgroundColor: seasonFill[season] }}
    />
  )
}
