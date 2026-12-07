import { useAnimation } from 'motion/react'
import type { ReactNode } from 'react'
import { forwardRef, useImperativeHandle, useRef } from 'react'
import type { AnimatedIcon, AnimatedIconHandle } from '@/components/ui/icon'

export type IconControls = ReturnType<typeof useAnimation>

type IconProps = Parameters<AnimatedIcon>[0]

type IconSpec = {
  draw: (controls: IconControls, size: number) => ReactNode
  start?: (controls: IconControls) => unknown
  stop?: (controls: IconControls) => unknown
}

export const svgProps = (size: number) =>
  ({
    xmlns: 'http://www.w3.org/2000/svg',
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }) as const

const playVariant = (controls: IconControls) => controls.start('animate')
const restVariant = (controls: IconControls) => controls.start('normal')

export function animatedIcon(
  name: string,
  { draw, start = playVariant, stop = restVariant }: IconSpec,
): AnimatedIcon {
  const Icon = forwardRef<AnimatedIconHandle, Omit<IconProps, 'ref'>>(
    ({ onMouseEnter, onMouseLeave, size = 28, animateOnHover = true, ...props }, ref) => {
      const controls = useAnimation()
      const controlled = useRef(false)

      useImperativeHandle(ref, () => {
        controlled.current = true
        return {
          startAnimation: () => void start(controls),
          stopAnimation: () => void stop(controls),
        }
      })

      return (
        <div
          {...props}
          onMouseEnter={(event) => {
            if (!controlled.current && animateOnHover) void start(controls)
            else onMouseEnter?.(event)
          }}
          onMouseLeave={(event) => {
            if (controlled.current) onMouseLeave?.(event)
            else void stop(controls)
          }}
        >
          {draw(controls, size)}
        </div>
      )
    },
  )
  Icon.displayName = name
  return Icon
}
