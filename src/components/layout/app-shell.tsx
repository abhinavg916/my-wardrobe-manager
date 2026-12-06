import { Link, useLocation } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { createContext, useContext, useState } from 'react'
import { createPortal } from 'react-dom'
import { useIconHover } from '@/components/ui/icon'
import { readOnly } from '@/lib/read-only'
import type { Destination, NavLocation } from './navigation'
import { destinations } from './navigation'

function NavLink({ destination, location }: { destination: Destination; location: NavLocation }) {
  const { label, icon: AnimatedIcon, isActive, ...link } = destination
  const { iconRef, start, stop } = useIconHover()
  return (
    <Link
      {...link}
      activeOptions={{ exact: true, includeSearch: true }}
      data-current={isActive(location) || undefined}
      onMouseEnter={start}
      onMouseLeave={stop}
      className="relative flex h-12 items-center gap-1.5 px-2.5 text-sm font-medium text-muted-foreground transition-colors after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 after:transition-opacity hover:text-foreground data-current:text-foreground data-current:after:opacity-100"
    >
      <AnimatedIcon ref={iconRef} size={16} className="flex" />
      {label}
    </Link>
  )
}

const TopBarSlotContext = createContext<HTMLElement | null>(null)

export function TopBarActions({ children }: { children: ReactNode }) {
  const slot = useContext(TopBarSlotContext)
  return slot ? createPortal(children, slot) : null
}

function TopBar({
  actionsRef,
  search,
}: {
  actionsRef: (element: HTMLDivElement | null) => void
  search?: ReactNode
}) {
  const routerLocation = useLocation()
  const location: NavLocation = {
    pathname: routerLocation.pathname,
    search: routerLocation.search,
  }

  return (
    <header className="z-20 shrink-0 border-b bg-background">
      <div className="flex h-12 items-center gap-6 px-6">
        <Link to="/" className="flex items-baseline gap-2.5 whitespace-nowrap">
          <span className="font-heading text-base font-medium">Closetmate</span>
          {readOnly && <span className="text-xs text-muted-foreground">Read-only copy</span>}
        </Link>
        <nav className="flex flex-1 items-center" aria-label="Main">
          {destinations.map((destination) => (
            <NavLink key={destination.label} destination={destination} location={location} />
          ))}
        </nav>
        <div ref={actionsRef} className="flex items-center gap-2 empty:hidden" />
        {search}
      </div>
    </header>
  )
}

export function AppShell({ children, search }: { children: ReactNode; search?: ReactNode }) {
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null)
  return (
    <TopBarSlotContext.Provider value={actionsSlot}>
      <div className="flex h-dvh min-w-[960px] flex-col overflow-hidden">
        <TopBar actionsRef={setActionsSlot} search={search} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </TopBarSlotContext.Provider>
  )
}
