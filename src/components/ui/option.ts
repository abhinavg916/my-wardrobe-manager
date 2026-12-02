import type { ReactNode } from 'react'

export type Option<V extends string = string> = {
  value: V
  label: string
  icon?: ReactNode
  group?: string
  count?: number
  hint?: ReactNode
}
