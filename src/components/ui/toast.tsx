import { Toast } from '@base-ui/react/toast'
import { CircleAlert, CircleCheck, Sparkles, Trash2, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { buttonVariants } from '@/components/shadcn/button'
import { cn } from '@/lib/utils'
import type { LucideIcon } from './icon'

type ToastTone = 'success' | 'error' | 'info' | 'undo'

export const toastManager = Toast.createToastManager()

type ToastOptions = { description?: string; timeout?: number }

type ExtraAction = { label: string; onClick: () => void }

type ToastData = { extra?: ExtraAction }

type UndoableOptions = {
  title: string
  description?: string
  timeout?: number
  tone?: Extract<ToastTone, 'undo' | 'success'>
  extra?: ExtraAction
  onCommit?: () => void
  onUndo?: () => void
}

const pendingCommits = new Map<string, () => void>()

function undoable({
  title,
  description,
  timeout = 6000,
  tone = 'undo',
  extra,
  onCommit,
  onUndo,
}: UndoableOptions) {
  let settled = false
  const commit = () => {
    if (settled) return
    settled = true
    pendingCommits.delete(id)
    onCommit?.()
  }
  const id = toastManager.add({
    title,
    description,
    type: tone,
    timeout,
    data: extra ? ({ extra } satisfies ToastData) : undefined,
    actionProps: {
      children: 'Undo',
      onClick: () => {
        if (settled) return
        settled = true
        pendingCommits.delete(id)
        toastManager.close(id)
        onUndo?.()
      },
    },
    onClose: commit,
  })
  pendingCommits.set(id, commit)
  return id
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    for (const commit of [...pendingCommits.values()]) commit()
  })
}

const show = (tone: ToastTone, defaultTimeout: number) => (title: string, options?: ToastOptions) =>
  toastManager.add({ title, type: tone, timeout: defaultTimeout, ...options })

export const toast = {
  success: show('success', 4000),
  info: show('info', 5000),
  error: show('error', 8000),
  undoable,
  dismiss: (id?: string) => toastManager.close(id),
}

const toneIcons: Record<ToastTone, { icon: LucideIcon; className: string }> = {
  success: { icon: CircleCheck, className: 'text-foreground' },
  error: { icon: CircleAlert, className: 'text-destructive' },
  info: { icon: Sparkles, className: 'text-foreground' },
  undo: { icon: Trash2, className: 'text-muted-foreground' },
}

const isTone = (value: string | undefined): value is ToastTone =>
  value === 'success' || value === 'error' || value === 'info' || value === 'undo'

function ToastList() {
  const { toasts } = Toast.useToastManager()
  return toasts.map((item) => {
    const tone = toneIcons[isTone(item.type) ? item.type : 'info']
    const ToneIcon = tone.icon
    const extra = (item.data as ToastData | undefined)?.extra
    return (
      <Toast.Root
        key={item.id}
        toast={item}
        className="absolute right-0 bottom-0 left-auto z-[calc(1000-var(--toast-index))] mr-0 h-[var(--height)] w-full origin-bottom rounded-xl border bg-popover text-popover-foreground shadow-lg transform-[translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))] [transition:transform_0.5s_cubic-bezier(0.22,1,0.36,1),opacity_0.5s,height_0.15s] select-none [--gap:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))] [--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))] [--peek:0.75rem] [--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))] after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-[''] data-ending-style:opacity-0 data-expanded:h-[var(--toast-height)] data-expanded:transform-[translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--offset-y)))] data-limited:opacity-0 data-starting-style:transform-[translateY(150%)] [&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:transform-[translateY(150%)] data-ending-style:data-[swipe-direction=down]:transform-[translateY(calc(var(--toast-swipe-movement-y)+150%))] data-expanded:data-ending-style:data-[swipe-direction=down]:transform-[translateY(calc(var(--toast-swipe-movement-y)+150%))] data-ending-style:data-[swipe-direction=right]:transform-[translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))] data-expanded:data-ending-style:data-[swipe-direction=right]:transform-[translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]"
      >
        <Toast.Content className="flex items-center gap-3 overflow-hidden py-3.5 pr-3 pl-4 transition-opacity duration-250 ease-out-soft data-behind:opacity-0 data-expanded:opacity-100">
          <span className={cn('grid shrink-0 place-items-center', tone.className)}>
            <ToneIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Toast.Title className="text-sm font-medium" />
            <Toast.Description className="text-sm text-muted-foreground" />
          </div>
          {extra && (
            <button
              type="button"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'shrink-0')}
              onClick={() => {
                toastManager.close(item.id)
                extra.onClick()
              }}
            >
              {extra.label}
            </button>
          )}
          <Toast.Action className={cn(buttonVariants({ size: 'sm' }), 'shrink-0')} />
          <Toast.Close
            aria-label="Dismiss"
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
              'shrink-0 text-muted-foreground',
            )}
          >
            <X />
          </Toast.Close>
        </Toast.Content>
      </Toast.Root>
    )
  })
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider toastManager={toastManager} limit={3}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed right-8 bottom-8 z-50 w-96">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}
