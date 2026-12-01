import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { IconButton } from './button'

export const Dialog = BaseDialog.Root
export const DialogTrigger = BaseDialog.Trigger
export const DialogClose = BaseDialog.Close

export const backdropClass =
  'fixed inset-0 min-h-dvh bg-backdrop transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0'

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
  initialFocus?: ComponentProps<typeof BaseDialog.Popup>['initialFocus']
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
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className={backdropClass} />
      <BaseDialog.Viewport className="fixed inset-0 flex items-center justify-center p-8">
        <BaseDialog.Popup
          initialFocus={initialFocus}
          className={cx(
            'relative flex max-h-[85dvh] w-full flex-col overflow-hidden border border-fg bg-elevated text-fg outline-none',
            'transition-[translate,opacity] duration-200 ease-out-soft data-starting-style:translate-y-2 data-starting-style:opacity-0 data-ending-style:translate-y-2 data-ending-style:opacity-0',
            sizes[size],
          )}
        >
          <div className="flex items-start gap-3 px-7 pt-6 pb-4">
            <div className="min-w-0 flex-1 pt-0.5">
              <BaseDialog.Title className="text-[13px] leading-6 font-medium tracking-[0.18em] uppercase">
                {title}
              </BaseDialog.Title>
              {description && (
                <BaseDialog.Description className="mt-0.5 text-sm text-fg-muted">
                  {description}
                </BaseDialog.Description>
              )}
            </div>
            <BaseDialog.Close render={<IconButton icon={X} label="Close" size="sm" />} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 pb-7">
            {children}
          </div>
          {footer && (
            <div className="flex items-center justify-end gap-2 border-t border-line bg-elevated px-7 py-4">
              {footer}
            </div>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  )
}
