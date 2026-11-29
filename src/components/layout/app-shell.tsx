import { Link, useLocation } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useIconHover } from '@/components/ui/icon'
import { readOnly } from '@/lib/read-only'
import type { Destination, NavLocation } from './navigation'
import { destinations } from './navigation'

function NavLink({ destination, location }: { destination: Destination; location: NavLocation }) {
  const { label, icon: AnimatedIcon, isActive, section: _section, ...link } = destination
  const { iconRef, start, stop } = useIconHover()
  return (
    <Link
      {...link}
      activeOptions={{ exact: true, includeSearch: true }}
      data-current={isActive(location) || undefined}
      onMouseEnter={start}
      onMouseLeave={stop}
      className="label-caps flex items-center gap-3 px-3 py-2.5 text-fg-subtle transition-colors hover:text-fg data-current:text-fg data-current:underline data-current:decoration-1 data-current:underline-offset-[6px]"
    >
      <AnimatedIcon ref={iconRef} size={16} className="flex" />
      {label}
    </Link>
  )
}

function Brand() {
  return (
    <Link to="/" className="px-3 py-2 text-[17px] font-semibold tracking-[0.34em] uppercase">
      Closetmate
    </Link>
  )
}

function Sidebar() {
  const routerLocation = useLocation()
  const location: NavLocation = {
    pathname: routerLocation.pathname,
    search: routerLocation.search,
  }
  const section = (name: Destination['section']) =>
    destinations
      .filter((destination) => destination.section === name)
      .map((destination) => (
        <NavLink key={destination.label} destination={destination} location={location} />
      ))

  return (
    <aside className="sticky top-0 flex h-dvh flex-col gap-10 border-r border-line bg-canvas px-4 py-6">
      <div className="flex flex-col gap-1">
        <Brand />
        {readOnly && (
          <span className="px-3 text-[10px] tracking-[0.14em] text-fg-subtle uppercase">
            Read-only copy
          </span>
        )}
      </div>
      <nav className="flex flex-1 flex-col justify-between" aria-label="Main">
        <div className="flex flex-col gap-1">{section('primary')}</div>
        <div className="flex flex-col gap-1">{section('secondary')}</div>
      </nav>
    </aside>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh min-w-[960px] grid-cols-[15rem_minmax(0,1fr)]">
      <Sidebar />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
