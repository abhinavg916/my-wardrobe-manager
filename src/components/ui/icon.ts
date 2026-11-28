import type { LucideIcon } from 'lucide-react'
import type { ForwardRefExoticComponent, HTMLAttributes, RefAttributes } from 'react'
import { useRef } from 'react'

export type { LucideIcon }

export type AnimatedIconHandle = {
  startAnimation: () => void
  stopAnimation: () => void
}

export type AnimatedIcon = ForwardRefExoticComponent<
  HTMLAttributes<HTMLDivElement> & {
    size?: number
    animateOnHover?: boolean
  } & RefAttributes<AnimatedIconHandle>
>

export function useIconHover() {
  const iconRef = useRef<AnimatedIconHandle>(null)
  return {
    iconRef,
    start: () => iconRef.current?.startAnimation(),
    stop: () => iconRef.current?.stopAnimation(),
  }
}
