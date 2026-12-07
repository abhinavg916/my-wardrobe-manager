import { linkOptions } from '@tanstack/react-router'
import {
  ChartColumnIncreasingIcon,
  HeartIcon,
  LayoutGridIcon,
  MapPinIcon,
  SparklesIcon,
  StampIcon,
  SunIcon,
  UserIcon,
  WashingMachineIcon,
} from '@/components/icons/animated-icons'

export type NavLocation = { pathname: string; search: { status?: string } }

const underPath = (prefix: string) => (location: NavLocation) =>
  location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)

export const destinations = linkOptions([
  {
    to: '/',
    label: 'Today',
    icon: SunIcon,
    isActive: (location: NavLocation) => location.pathname === '/',
  },
  {
    to: '/stylist',
    label: 'Stylist',
    icon: SparklesIcon,
    isActive: (location: NavLocation) =>
      underPath('/stylist')(location) || underPath('/outfits')(location),
  },
  {
    to: '/brands',
    label: 'Brands',
    icon: StampIcon,
    isActive: underPath('/brands'),
  },
  {
    to: '/closet',
    label: 'Closet',
    icon: LayoutGridIcon,
    isActive: (location: NavLocation) =>
      (location.pathname === '/closet' && location.search.status !== 'wishlist') ||
      underPath('/items')(location),
  },
  {
    to: '/closet',
    search: { status: 'wishlist' },
    label: 'Wishlist',
    icon: HeartIcon,
    isActive: (location: NavLocation) =>
      (location.pathname === '/closet' && location.search.status === 'wishlist') ||
      underPath('/requests')(location),
  },
  {
    to: '/trips',
    label: 'Trips',
    icon: MapPinIcon,
    isActive: underPath('/trips'),
  },
  {
    to: '/stats',
    label: 'Stats',
    icon: ChartColumnIncreasingIcon,
    isActive: underPath('/stats'),
  },
  {
    to: '/laundry',
    label: 'Laundry',
    icon: WashingMachineIcon,
    isActive: underPath('/laundry'),
  },
  {
    to: '/profile',
    label: 'My profile',
    icon: UserIcon,
    isActive: underPath('/profile'),
  },
])

export type Destination = (typeof destinations)[number]
