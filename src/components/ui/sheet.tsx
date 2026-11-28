import { Drawer } from '@base-ui/react/drawer'
import { X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { IconButton } from './button'

export function Sheet(props: Omit<ComponentProps<typeof Drawer.Root>, 'swipeDirection'>) {
  return <Drawer.Root swipeDirection="right" {...props} />
}

export const SheetTrigger = Drawer.Trigger
export const SheetClose = Drawer.Close

type SheetContentProps = {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}

export function SheetContent({ title, description, children, footer }: SheetContentProps) {
  return (
    <Drawer.Portal>
      <Drawer.Backdrop className="fixed inset-0 min-h-dvh bg-backdrop opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 ease-out-soft data-swiping:duration-0 data-starting-style:opacity-0 data-ending-style:opacity-0" />
      <Drawer.Viewport className="fixed inset-0 flex justify-end">
        <Drawer.Popup className="flex h-full w-104 max-w-[calc(100vw-4rem)] flex-col border-l border-fg bg-elevated text-fg outline-none transform-[translateX(var(--drawer-swipe-movement-x))] transition-transform duration-300 ease-out-soft data-swiping:select-none data-starting-style:transform-[translateX(100%)] data-ending-style:transform-[translateX(100%)]">
          <div className="flex items-start gap-3 border-b border-line px-7 pt-6 pb-5">
            <div className="min-w-0 flex-1 pt-0.5">
              <Drawer.Title className="text-[13px] leading-6 font-medium tracking-[0.18em] uppercase">
                {title}
              </Drawer.Title>
              {description && (
                <Drawer.Description className="mt-0.5 text-sm text-fg-muted">
                  {description}
                </Drawer.Description>
              )}
            </div>
            <Drawer.Close render={<IconButton icon={X} label="Close" size="sm" />} />
          </div>
          <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 py-6">
            {children}
          </Drawer.Content>
          {footer && (
            <div className="flex items-center gap-2 border-t border-line px-7 py-4">{footer}</div>
          )}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  )
}
