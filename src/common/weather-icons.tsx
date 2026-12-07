import {
  CloudRainIcon,
  CloudSunIcon,
  SnowflakeIcon,
  SunIcon,
} from '@/components/icons/animated-icons'
import type { ReactNode } from 'react'
import type { Weather } from '#shared/model/schema.ts'

export const weatherIcons: Record<Weather, ReactNode> = {
  hot: <SunIcon size={15} className="flex" />,
  mild: <CloudSunIcon size={15} className="flex" />,
  cold: <SnowflakeIcon size={15} className="flex" />,
  rainy: <CloudRainIcon size={15} className="flex" />,
}
