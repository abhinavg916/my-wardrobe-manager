import { linkOptions } from '@tanstack/react-router'
import {
  BookmarkIcon,
  CalendarCheckIcon,
  ChartColumnIncreasingIcon,
  HeartIcon,
  LayersIcon,
  LayoutGridIcon,
  MapPinIcon,
  SettingsIcon,
  SparklesIcon,
} from 'lucide-animated'
import { readOnly } from '@/lib/read-only'

export type NavLocation = { pathname: string; search: { status?: string } }

const underPath = (prefix: string) => (location: NavLocation) =>
  location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)

const allDestinations = linkOptions([
  {
    to: '/',
    label: 'Closet',
    icon: LayoutGridIcon,
    isActive: (location: NavLocation) =>
      (location.pathname === '/' && location.search.status !== 'wishlist') ||
      underPath('/items')(location),
    section: 'primary',
  },
  {
    to: '/',
    search: { status: 'wishlist' },
    label: 'Wishlist',
    icon: HeartIcon,
    isActive: (location: NavLocation) =>
      location.pathname === '/' && location.search.status === 'wishlist',
    section: 'primary',
  },
  {
    to: '/stylist',
    label: 'Stylist',
    icon: SparklesIcon,
    isActive: underPath('/stylist'),
    section: 'primary',
  },
  {
    to: '/outfits',
    label: 'Outfits',
    icon: LayersIcon,
    isActive: underPath('/outfits'),
    section: 'primary',
  },
  {
    to: '/trips',
    label: 'Trips',
    icon: MapPinIcon,
    isActive: underPath('/trips'),
    section: 'primary',
  },
  {
    to: '/log',
    label: 'Log',
    icon: CalendarCheckIcon,
    isActive: underPath('/log'),
    section: 'primary',
  },
  {
    to: '/stats',
    label: 'Stats',
    icon: ChartColumnIncreasingIcon,
    isActive: underPath('/stats'),
    section: 'primary',
  },
  {
    to: '/brands',
    label: 'Brands',
    icon: BookmarkIcon,
    isActive: underPath('/brands'),
    section: 'secondary',
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: SettingsIcon,
    isActive: underPath('/settings'),
    section: 'secondary',
  },
])

const editingOnly = new Set<string>(['/log', '/settings'])

export const destinations = readOnly
  ? allDestinations.filter((destination) => !editingOnly.has(destination.to))
  : allDestinations

export type Destination = (typeof destinations)[number]
