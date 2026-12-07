import { Search } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { IconButton } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { useShortcut } from '@/lib/shortcuts'

const loadCommandSearch = () => import('./command-search')

const CommandSearch = lazy(() =>
  loadCommandSearch().then((module) => ({ default: module.CommandSearch })),
)

export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)

  const show = () => {
    setOpened(true)
    setOpen(true)
  }

  useShortcut(
    ['meta+k', 'ctrl+k'],
    () => {
      setOpened(true)
      setOpen((current) => !current)
    },
    {
      preventDefault: true,
      inFields: true,
    },
  )

  return (
    <>
      <Tooltip content="Search and actions (⌘K)" side="bottom">
        <IconButton
          icon={Search}
          label="Search and actions"
          onClick={show}
          onPointerEnter={() => void loadCommandSearch()}
          onFocus={() => void loadCommandSearch()}
        />
      </Tooltip>
      {opened && (
        <Suspense>
          <CommandSearch open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  )
}
