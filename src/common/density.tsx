import { Grid2x2, Grid3x3, Square } from 'lucide-react'
import * as z from 'zod'
import type { Option } from '@/components/ui/option'

export const DensityParamSchema = z.enum(['compact', 'comfortable']).optional().catch(undefined)

export type Density = NonNullable<z.infer<typeof DensityParamSchema>> | 'default'

export const densityOptions: Option<Density>[] = [
  { value: 'compact', label: 'Compact', icon: <Grid3x3 size={14} />, count: 8 },
  { value: 'default', label: 'Default', icon: <Grid2x2 size={14} />, count: 6 },
  { value: 'comfortable', label: 'Comfortable', icon: <Square size={14} />, count: 4 },
]

export const densityGrids: Record<Density, string> = {
  compact: 'grid-cols-8 gap-x-4 gap-y-8',
  default: 'grid-cols-6 gap-x-6 gap-y-12',
  comfortable: 'grid-cols-4 gap-x-8 gap-y-14',
}

export const densityParam = (density: Density) => (density === 'default' ? undefined : density)
