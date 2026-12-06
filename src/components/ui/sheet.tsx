import type { ReactNode } from 'react'
import {
  Sheet as ShadcnSheet,
  SheetClose as ShadcnSheetClose,
  SheetContent as ShadcnSheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger as ShadcnSheetTrigger,
} from '@/components/shadcn/sheet'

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
    <ShadcnSheetContent side="right" className="data-[side=right]:max-w-md">
      <SheetHeader className="pr-12">
        <SheetTitle>{title}</SheetTitle>
        {description && <SheetDescription>{description}</SheetDescription>}
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      {footer && <SheetFooter>{footer}</SheetFooter>}
    </ShadcnSheetContent>
  )
}
