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
            'relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-2xl border border-line bg-elevated text-fg shadow-popup outline-none',
            'transition-[scale,opacity] duration-150 ease-out-soft data-starting-style:scale-[0.98] data-starting-style:opacity-0 data-ending-style:scale-[0.98] data-ending-style:opacity-0',
            sizes[size],
          )}
        >
          <div className="flex items-start gap-3 px-6 pt-5 pb-3">
            <div className="min-w-0 flex-1 pt-0.5">
              <BaseDialog.Title className="text-base leading-6 font-semibold">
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
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
            {children}
          </div>
          {footer && (
            <div className="flex items-center justify-end gap-2 border-t border-line bg-elevated px-6 py-3.5">
              {footer}
            </div>
          )}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  )
}
