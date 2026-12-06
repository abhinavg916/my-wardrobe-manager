import type { ComponentProps, ReactNode } from 'react'
import {
  Dialog as ShadcnDialog,
  DialogClose as ShadcnDialogClose,
  DialogContent as ShadcnDialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger as ShadcnDialogTrigger,
} from '@/components/shadcn/dialog'
import { cn } from '@/lib/utils'

export const Dialog = ShadcnDialog
export const DialogTrigger = ShadcnDialogTrigger
export const DialogClose = ShadcnDialogClose

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

type DialogContentProps = {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  size?: keyof typeof sizes
  initialFocus?: ComponentProps<typeof ShadcnDialogContent>['initialFocus']
}

export function DialogContent({
  title,
  description,
  children,
  footer,
  size = 'md',
  initialFocus,
}: DialogContentProps) {
  return (
    <ShadcnDialogContent
      initialFocus={initialFocus}
      className={cn('flex max-h-[85dvh] flex-col', sizes[size])}
    >
      <DialogHeader className="pr-8">
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      <div className="-mx-4 -my-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-1">
        {children}
      </div>
      {footer && <DialogFooter>{footer}</DialogFooter>}
    </ShadcnDialogContent>
  )
}
