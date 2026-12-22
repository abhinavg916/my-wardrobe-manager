import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  ChartColumnIncreasing,
  Heart,
  Layers,
  LayoutGrid,
  MapPin,
  Palette,
  Plus,
  Receipt,
  Send,
  Settings,
  Shirt,
  Sparkles,
  Stamp,
  Sun,
  User,
  WashingMachine,
  Wrench,
} from 'lucide-react'
import type { Command } from '@/components/ui/command'
import { CommandPalette } from '@/components/ui/command'
import {
  brandsQuery,
  categoriesQuery,
  itemsQuery,
  outfitsQuery,
  tripsQuery,
} from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import { colorFamilyLabels, statusLabels } from './labels'
import { outfitTitle } from './outfit-items'
import { guideFor, lineOf } from '#shared/brands/labels.ts'

const GO = 'Go to'
const ACTIONS = 'Actions'

function useCommands(open: boolean): Command[] {
  const navigate = useNavigate()
  const items = useQuery({ ...itemsQuery, enabled: open })
  const brands = useQuery({ ...brandsQuery, enabled: open })
  const categories = useQuery({ ...categoriesQuery, enabled: open })
  const outfits = useQuery({ ...outfitsQuery, enabled: open })
  const trips = useQuery({ ...tripsQuery, enabled: open })

  const brandName = new Map((brands.data ?? []).map((brand) => [brand.id, brand.name]))
  const categoryName = new Map(
    (categories.data ?? []).map((category) => [category.id, category.name]),
  )

  const pages: Command[] = [
    {
      id: 'go-today',
      label: 'Today',
      icon: <Sun />,
      keywords: 'what to wear log yesterday',
      run: () => void navigate({ to: '/' }),
    },
    {
      id: 'go-stylist',
      label: 'Stylist',
      icon: <Sparkles />,
      run: () => void navigate({ to: '/stylist' }),
    },
    {
      id: 'go-colours',
      label: 'Colour combinations',
      icon: <Palette />,
      keywords: 'palettes stylist',
      run: () => void navigate({ to: '/stylist', search: { view: 'colours' } }),
    },
    {
      id: 'go-gaps',
      label: 'Wardrobe gaps',
      icon: <Sparkles />,
      keywords: 'stylist missing essentials',
      run: () => void navigate({ to: '/stylist', search: { view: 'gaps' } }),
    },
    {
      id: 'go-saved',
      label: 'Saved outfits',
      icon: <Layers />,
      keywords: 'stylist',
      run: () => void navigate({ to: '/stylist', search: { view: 'saved' } }),
    },
    {
      id: 'go-brands',
      label: 'Brands',
      icon: <Stamp />,
      keywords: 'tier list',
      run: () => void navigate({ to: '/brands' }),
    },
    {
      id: 'go-closet',
      label: 'Closet',
      icon: <LayoutGrid />,
      run: () => void navigate({ to: '/closet' }),
    },
    {
      id: 'go-wishlist',
      label: 'Wishlist',
      icon: <Heart />,
      run: () => void navigate({ to: '/closet', search: { status: 'wishlist' } }),
    },
    {
      id: 'go-trips',
      label: 'Trips',
      icon: <MapPin />,
      run: () => void navigate({ to: '/trips' }),
    },
    {
      id: 'go-stats',
      label: 'Stats',
      icon: <ChartColumnIncreasing />,
      run: () => void navigate({ to: '/stats' }),
    },
    {
      id: 'go-laundry',
      label: 'Laundry',
      icon: <WashingMachine />,
      keywords: 'care wash',
      run: () => void navigate({ to: '/laundry' }),
    },
    {
      id: 'go-profile',
      label: 'My profile',
      icon: <User />,
      keywords: 'body sizes goals',
      run: () => void navigate({ to: '/profile' }),
    },
    ...(readOnly
      ? []
      : [
          {
            id: 'go-bills',
            label: 'Bills',
            icon: <Receipt />,
            keywords: 'invoice receipt bought store',
            run: () => void navigate({ to: '/bills' }),
          },
          {
            id: 'go-settings',
            label: 'Settings',
            icon: <Settings />,
            keywords: 'categories occasions',
            run: () => void navigate({ to: '/settings' }),
          },
          {
            id: 'go-kit',
            label: 'UI kit',
            icon: <Wrench />,
            run: () => void navigate({ to: '/kit' }),
          },
        ]),
  ].map((command) => ({ ...command, group: GO }))

  const actions: Command[] = readOnly
    ? []
    : [
        {
          id: 'add-item',
          label: 'Add an item',
          icon: <Plus />,
          keywords: 'new piece closet',
          run: () => void navigate({ to: '/closet', search: { open: 'add' } }),
        },
        {
          id: 'add-bill',
          label: 'Add from a bill',
          icon: <Receipt />,
          keywords: 'invoice receipt pdf bought store shop scan',
          run: () => void navigate({ to: '/closet', search: { open: 'bill' } }),
        },
        {
          id: 'add-wish',
          label: 'Add to the wishlist',
          icon: <Heart />,
          keywords: 'new piece',
          run: () => void navigate({ to: '/closet', search: { status: 'wishlist', open: 'add' } }),
        },
        {
          id: 'request',
          label: 'Request an item from Claude',
          icon: <Send />,
          keywords: 'research find wishlist',
          run: () =>
            void navigate({ to: '/closet', search: { status: 'wishlist', open: 'request' } }),
        },
        {
          id: 'build-outfit',
          label: 'Build an outfit',
          icon: <Layers />,
          keywords: 'new outfit',
          run: () => void navigate({ to: '/outfits/new' }),
        },
        {
          id: 'new-trip',
          label: 'New trip',
          icon: <MapPin />,
          run: () => void navigate({ to: '/trips', search: { open: 'new' } }),
        },
      ].map((command) => ({ ...command, group: ACTIONS }))

  const pieces: Command[] = (items.data ?? [])
    .filter((item) => item.status !== 'retired')
    .map((item) => {
      const brand = item.brandId ? brandName.get(item.brandId) : undefined
      const line = lineOf(item, brand === undefined ? undefined : { name: brand })
      return {
        id: `item-${item.id}`,
        group: 'Pieces',
        label: item.name,
        icon: <Shirt />,
        hint: item.status === 'active' ? brand : statusLabels[item.status],
        keywords: [
          brand,
          categoryName.get(item.categoryId),
          item.productName,
          line?.name,
          ...item.colors.map((color) => colorFamilyLabels[color.family]),
          ...item.tags,
        ]
          .filter(Boolean)
          .join(' '),
        run: () => void navigate({ to: '/items/$itemId', params: { itemId: item.id } }),
      }
    })

  const brandCommands: Command[] = (brands.data ?? []).map((brand) => ({
    id: `brand-${brand.id}`,
    group: 'Brands',
    label: brand.name,
    icon: <Stamp />,
    hint: brand.rank ? `Tier ${brand.rank}` : undefined,
    keywords: [
      ...brand.knownFor.map((entry) => entry.segment),
      ...(guideFor(brand)?.lines.map((line) => line.name) ?? []),
    ].join(' '),
    run: () => void navigate({ to: '/brands/$brandId', params: { brandId: brand.id } }),
  }))

  const outfitCommands: Command[] = (outfits.data ?? []).map((outfit) => ({
    id: `outfit-${outfit.id}`,
    group: 'Outfits',
    label: outfitTitle(outfit),
    icon: <Layers />,
    keywords: outfit.tags.join(' '),
    run: () => void navigate({ to: '/outfits/$outfitId', params: { outfitId: outfit.id } }),
  }))

  const tripCommands: Command[] = (trips.data ?? []).map((trip) => ({
    id: `trip-${trip.id}`,
    group: 'Trips',
    label: trip.name,
    icon: <MapPin />,
    keywords: trip.destination,
    run: () => void navigate({ to: '/trips/$tripId', params: { tripId: trip.id } }),
  }))

  return [...actions, ...pages, ...pieces, ...brandCommands, ...outfitCommands, ...tripCommands]
}

export function CommandSearch({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const commands = useCommands(open)
  return (
    <CommandPalette
      open={open}
      onOpenChange={onOpenChange}
      commands={commands}
      alwaysShown={[ACTIONS, GO]}
      placeholder="Search pieces, brands, outfits, trips or pages…"
    />
  )
}
