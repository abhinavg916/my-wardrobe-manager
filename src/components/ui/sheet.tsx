import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  Sheet as ShadcnSheet,
  SheetClose as ShadcnSheetClose,
  SheetContent as ShadcnSheetContent,
  SheetDescription,
  SheetFooter,
  SheetTitle,
  SheetTrigger as ShadcnSheetTrigger,
} from '@/components/shadcn/sheet'
import { IconButton } from './button'

export const Sheet = ShadcnSheet
export const SheetTrigger = ShadcnSheetTrigger
export const SheetClose = ShadcnSheetClose

type SheetContentProps = {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}

export function SheetContent({ title, description, children, footer }: SheetContentProps) {
  return (
    <ShadcnSheetContent
      side="right"
      showCloseButton={false}
      className="gap-0 data-[side=right]:w-104 data-[side=right]:max-w-[calc(100vw-4rem)]"
    >
      <div className="flex items-start gap-3 px-6 pt-6 pb-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </div>
        <ShadcnSheetClose render={<IconButton icon={X} label="Close" size="sm" />} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-2 pb-6">
        {children}
      </div>
      {footer && (
        <SheetFooter className="mt-0 flex-row items-center border-t px-6 py-4">
          {footer}
        </SheetFooter>
      )}
    </ShadcnSheetContent>
  )
}
