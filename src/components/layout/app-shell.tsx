import { Link, useLocation } from '@tanstack/react-router'
import { Shirt } from 'lucide-react'
import type { ReactNode } from 'react'
import { useIconHover } from '@/components/ui/icon'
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
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg data-current:bg-accent-soft data-current:text-accent-ink"
    >
      <AnimatedIcon ref={iconRef} size={18} className="flex" />
      {label}
    </Link>
  )
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
      <span className="grid size-8 place-items-center rounded-xl bg-accent text-accent-fg shadow-card">
        <Shirt size={17} strokeWidth={2} />
      </span>
      <span className="text-[15px] font-semibold tracking-tight">Closetmate</span>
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
    <aside className="sticky top-0 flex h-dvh flex-col gap-6 border-r border-line bg-surface px-3 py-4">
      <Brand />
      <nav className="flex flex-1 flex-col justify-between" aria-label="Main">
        <div className="flex flex-col gap-0.5">{section('primary')}</div>
        <div className="flex flex-col gap-0.5">{section('secondary')}</div>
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
