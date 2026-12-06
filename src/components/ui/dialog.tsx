import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import {
  Dialog as ShadcnDialog,
  DialogClose as ShadcnDialogClose,
  DialogContent as ShadcnDialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger as ShadcnDialogTrigger,
} from '@/components/shadcn/dialog'
import { cn } from '@/lib/utils'
import { IconButton } from './button'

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
      showCloseButton={false}
      className={cn('flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0', sizes[size])}
    >
      <div className="flex items-start gap-3 px-6 pt-6 pb-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1.5">
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </div>
        <ShadcnDialogClose render={<IconButton icon={X} label="Close" size="sm" />} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">{children}</div>
      {footer && <DialogFooter className="mx-0 mb-0 items-center px-6 py-4">{footer}</DialogFooter>}
    </ShadcnDialogContent>
  )
}
