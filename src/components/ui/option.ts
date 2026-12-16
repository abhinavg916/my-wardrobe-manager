import type { ReactNode } from 'react'

export type Option<V extends string = string> = {
  value: V
  label: string
  icon?: ReactNode
  group?: string
  nested?: boolean
  count?: number
  hint?: ReactNode
}
