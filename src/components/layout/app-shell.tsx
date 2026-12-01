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
      className="label-caps -mb-px flex h-12 items-center gap-2 border-b border-transparent px-2.5 text-fg-subtle transition-colors hover:text-fg data-current:border-fg data-current:text-fg"
    >
      <AnimatedIcon ref={iconRef} size={14} className="flex" />
      {label}
    </Link>
  )
}

const TopBarSlotContext = createContext<HTMLElement | null>(null)

export function TopBarActions({ children }: { children: ReactNode }) {
  const slot = useContext(TopBarSlotContext)
  return slot ? createPortal(children, slot) : null
}

function TopBar({ actionsRef }: { actionsRef: (element: HTMLDivElement | null) => void }) {
  const routerLocation = useLocation()
  const location: NavLocation = {
    pathname: routerLocation.pathname,
    search: routerLocation.search,
  }

  return (
    <header className="z-20 shrink-0 border-b border-line bg-canvas">
      <div className="flex h-12 items-center gap-6 px-6">
        <Link to="/" className="flex items-baseline gap-3 whitespace-nowrap">
          <span className="text-[15px] font-semibold tracking-[0.3em] uppercase">Closetmate</span>
          {readOnly && (
            <span className="text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
              Read-only copy
            </span>
          )}
        </Link>
        <nav className="flex flex-1 items-center" aria-label="Main">
          {destinations.map((destination) => (
            <NavLink key={destination.label} destination={destination} location={location} />
          ))}
        </nav>
        <div ref={actionsRef} className="flex items-center gap-2 empty:hidden" />
      </div>
    </header>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null)
  return (
    <TopBarSlotContext.Provider value={actionsSlot}>
      <div className="flex h-dvh min-w-[960px] flex-col overflow-hidden">
        <TopBar actionsRef={setActionsSlot} />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </TopBarSlotContext.Provider>
  )
}
