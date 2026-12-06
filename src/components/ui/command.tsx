import { Autocomplete } from '@base-ui/react/autocomplete'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'

export type Command = {
  id: string
  label: string
  group: string
  icon?: ReactNode
  hint?: ReactNode
  keywords?: string
  run: () => void
}

type CommandGroup = { value: string; items: Command[] }

const searchText = (command: Command) => `${command.label} ${command.keywords ?? ''}`.toLowerCase()

function groupsOf(commands: readonly Command[], query: string, alwaysShown: readonly string[]) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matching = commands.filter((command) =>
    words.length === 0
      ? alwaysShown.includes(command.group)
      : words.every((word) => searchText(command).includes(word)),
  )
  const groups: CommandGroup[] = []
  for (const command of matching) {
    const group = groups.find((entry) => entry.value === command.group)
    if (group) {
      if (group.items.length < 8 || words.length === 0) group.items.push(command)
    } else groups.push({ value: command.group, items: [command] })
  }
  return groups
}

type CommandPaletteProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  commands: readonly Command[]
  alwaysShown: readonly string[]
  placeholder?: string
}

export function CommandPalette({
  open,
  onOpenChange,
  commands,
  alwaysShown,
  placeholder = 'Search…',
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const groups = groupsOf(commands, query, alwaysShown)

  const run = (command: Command) => {
    onOpenChange(false)
    setQuery('')
    command.run()
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setQuery('')
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          aria-label="Search and commands"
          className="fixed top-[14dvh] left-1/2 z-50 flex max-h-[min(32rem,72dvh)] w-full max-w-xl -translate-x-1/2 flex-col overflow-hidden rounded-xl bg-popover text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
        >
          <Autocomplete.Root
            open
            inline
            items={groups}
            filteredItems={groups}
            value={query}
            onValueChange={setQuery}
            itemToStringValue={(command: Command) => command.label}
            autoHighlight="always"
            keepHighlight
          >
            <div className="flex h-12 items-center gap-2 border-b px-3">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <Autocomplete.Input
                aria-label="Search pieces, brands, pages and actions"
                placeholder={placeholder}
                className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <kbd className="shrink-0 rounded-md border px-1.5 py-0.5 font-sans text-xs text-muted-foreground">
                Esc
              </kbd>
            </div>
            <Autocomplete.Empty>
              <p className="px-4 py-8 text-center text-muted-foreground">Nothing matches.</p>
            </Autocomplete.Empty>
            <Autocomplete.List className="min-h-0 overflow-y-auto overscroll-contain p-1.5 [scroll-padding-block:0.375rem]">
              {(group: CommandGroup) => (
                <Autocomplete.Group
                  key={group.value}
                  items={group.items}
                  className="not-last:mb-1.5"
                >
                  <Autocomplete.GroupLabel className="px-2 py-1.5 text-xs text-muted-foreground">
                    {group.value}
                  </Autocomplete.GroupLabel>
                  <Autocomplete.Collection>
                    {(command: Command) => (
                      <Autocomplete.Item
                        key={command.id}
                        value={command}
                        onClick={() => run(command)}
                        className="flex min-h-9 items-center gap-2.5 rounded-md px-2 outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
                      >
                        {command.icon}
                        <span className="min-w-0 flex-1 truncate">{command.label}</span>
                        {command.hint && (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {command.hint}
                          </span>
                        )}
                      </Autocomplete.Item>
                    )}
                  </Autocomplete.Collection>
                </Autocomplete.Group>
              )}
            </Autocomplete.List>
          </Autocomplete.Root>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
