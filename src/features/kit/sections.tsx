import {
  CloudRainIcon,
  CloudSunIcon,
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  SnowflakeIcon,
  SparklesIcon,
  SquarePenIcon,
  SunIcon,
  UndoIcon,
} from '@/components/icons/animated-icons'
import {
  Camera,
  Ellipsis,
  Grid2x2,
  Grid3x3,
  Heart,
  Info,
  Pencil,
  Plus,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Button, IconButton } from '@/components/ui/button'
import { Reveal, RevealToggle } from '@/components/ui/reveal'
import type { Command } from '@/components/ui/command'
import { CommandPalette } from '@/components/ui/command'
import {
  Checkbox,
  Chip,
  ChipGroup,
  SegmentedControl,
  Separator,
  Tab,
  Tabs,
  TabsList,
  TabsPanel,
} from '@/components/ui/choice'
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Progress,
  Skeleton,
  Spinner,
} from '@/components/ui/display'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '@/components/ui/item'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { HoverCard } from '@/components/ui/hover-card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RatingInput, Stars } from '@/components/ui/rating'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { toast } from '@/components/ui/toast'
import { Tooltip } from '@/components/ui/tooltip'
import { FormDemo } from './form-demo'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  )
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>
}

const tokenSwatches = [
  'bg-background',
  'bg-card',
  'bg-muted',
  'bg-accent',
  'bg-secondary',
  'bg-popover',
  'bg-primary',
  'bg-foreground',
  'bg-muted-foreground',
  'bg-border',
  'bg-input',
  'bg-ring',
  'bg-destructive',
]

export function ButtonsSection() {
  return (
    <Section title="Buttons (hover to animate)">
      <Row>
        <Button variant="primary" animatedIcon={PlusIcon}>
          Add item
        </Button>
        <Button animatedIcon={SquarePenIcon}>Edit</Button>
        <Button variant="soft" animatedIcon={SparklesIcon}>
          Style me
        </Button>
        <Button variant="ghost" animatedIcon={SlidersHorizontalIcon}>
          Filters
        </Button>
        <Button variant="danger" icon={Trash2}>
          Delete
        </Button>
        <Button disabled>Disabled</Button>
      </Row>
      <Row>
        <Button size="sm" variant="primary">
          Small
        </Button>
        <Button size="md" variant="primary">
          Medium
        </Button>
        <Button size="lg" variant="primary">
          Large
        </Button>
      </Row>
      <Row>
        <Tooltip content="Search">
          <IconButton animatedIcon={SearchIcon} label="Search" />
        </Tooltip>
        <Tooltip content="Upload a photo">
          <IconButton icon={Camera} label="Upload a photo" variant="secondary" />
        </Tooltip>
        <Tooltip content="Save to wishlist">
          <IconButton icon={Heart} label="Save to wishlist" variant="soft" />
        </Tooltip>
        <Tooltip content="Add">
          <IconButton animatedIcon={PlusIcon} label="Add" variant="primary" />
        </Tooltip>
      </Row>
    </Section>
  )
}

export function BadgesSection() {
  return (
    <Section title="Badges, loading, tokens">
      <Row>
        <Badge>Stored</Badge>
        <Badge tone="accent">Accent</Badge>
        <Badge tone="outline">Outline</Badge>
        <Badge tone="success">8.6 · on target</Badge>
        <Badge tone="info">Laundry</Badge>
        <Badge tone="warning">Must</Badge>
        <Badge tone="serious">Far from target</Badge>
        <Badge tone="violet" icon={Heart}>
          Wishlist
        </Badge>
        <Badge tone="danger">Error</Badge>
      </Row>
      <Row>
        <Spinner />
        <Skeleton className="h-10 w-32" />
        <Skeleton className="size-10" />
      </Row>
      <div className="grid grid-cols-14 gap-2">
        {tokenSwatches.map((swatch) => (
          <div key={swatch} title={swatch} className={`h-8 rounded-md border ${swatch}`} />
        ))}
      </div>
    </Section>
  )
}

const sampleCommands: Command[] = [
  { id: 'a', group: 'Actions', label: 'Add an item', run: () => toast.success('Add an item') },
  { id: 'b', group: 'Go to', label: 'Closet', run: () => toast.success('Closet') },
  {
    id: 'c',
    group: 'Pieces',
    label: 'White Oxford shirt',
    hint: 'Zara',
    run: () => toast.success('White Oxford shirt'),
  },
]

export function OverlaysSection() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  return (
    <Section title="Overlays">
      <Row>
        <Button onClick={() => setPaletteOpen(true)}>Command palette</Button>
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          commands={sampleCommands}
          alwaysShown={['Actions', 'Go to']}
        />
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger render={<Button icon={Pencil} />}>Dialog</DialogTrigger>
          <DialogContent
            title="Edit item"
            description="Long forms scroll inside; the header and footer stay put."
            footer={
              <>
                <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
                <Button variant="primary" onClick={() => setDialogOpen(false)}>
                  Save
                </Button>
              </>
            }
          >
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              {Array.from({ length: 4 }, (_, index) => (
                <p key={index}>Form fields go here.</p>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        <Sheet>
          <SheetTrigger render={<Button animatedIcon={SlidersHorizontalIcon} />}>
            Side panel
          </SheetTrigger>
          <SheetContent
            title="Filters"
            description="Slides in from the right."
            footer={
              <>
                <SheetClose render={<Button variant="ghost" className="flex-1" />}>
                  Clear
                </SheetClose>
                <SheetClose render={<Button variant="primary" className="flex-1" />}>
                  Show 24 items
                </SheetClose>
              </>
            }
          >
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              {Array.from({ length: 6 }, (_, index) => (
                <p key={index}>Filter groups go here.</p>
              ))}
            </div>
          </SheetContent>
        </Sheet>

        <Menu>
          <MenuTrigger
            render={<IconButton icon={Ellipsis} label="More actions" variant="secondary" />}
          />
          <MenuContent>
            <MenuItem icon={Pencil}>Edit</MenuItem>
            <MenuItem icon={Sparkles}>Find pairings</MenuItem>
            <MenuSeparator />
            <MenuItem icon={Trash2} tone="danger">
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>

        <Popover>
          <PopoverTrigger render={<Button />}>Popover</PopoverTrigger>
          <PopoverContent title="Cost per wear" width="sm">
            <p className="text-sm text-muted-foreground">
              ₹1,490 ÷ 12 wears = <span className="font-semibold text-foreground">₹124</span>
            </p>
          </PopoverContent>
        </Popover>

        <HoverCard
          width="sm"
          trigger={
            <a href="#hover-card" className="text-sm underline underline-offset-4">
              Hover card
            </a>
          }
        >
          <div className="flex flex-col gap-1">
            <p className="font-medium">Uniqlo</p>
            <p className="text-xs text-muted-foreground">
              Supima cotton tees · AIRism innerwear · Oxford shirts
            </p>
          </div>
        </HoverCard>
      </Row>
    </Section>
  )
}

export function ToastsSection() {
  return (
    <Section title="Toasts">
      <Row>
        <Button onClick={() => toast.success('Item saved')}>Success</Button>
        <Button onClick={() => toast.info('Tip', { description: 'Press N to add an item.' })}>
          Info
        </Button>
        <Button
          onClick={() =>
            toast.error('Could not save', { description: 'The server is not running.' })
          }
        >
          Error
        </Button>
        <Button
          variant="danger"
          animatedIcon={UndoIcon}
          onClick={() =>
            toast.undoable({
              title: 'Deleted “Black tee”',
              onCommit: () =>
                toast.info('Delete committed', { description: 'No Undo was pressed.' }),
              onUndo: () => toast.success('Restored'),
            })
          }
        >
          Delete with undo
        </Button>
        <Button
          onClick={() =>
            toast.undoable({
              tone: 'success',
              title: 'Logged for today',
              description: 'Evening out',
              onUndo: () => toast.info('Log removed'),
            })
          }
        >
          Success with undo
        </Button>
      </Row>
    </Section>
  )
}

const viewOptions = [
  { value: 'grid', label: 'Grid' },
  { value: 'list', label: 'List' },
] as const

const sizeOptions = [
  { value: 'small', label: 'Small', icon: <Grid3x3 size={14} /> },
  { value: 'medium', label: 'Medium', icon: <Grid2x2 size={14} /> },
  { value: 'large', label: 'Large', icon: <Square size={14} /> },
] as const

const sortOptions = [
  { value: 'recent', label: 'Recently added' },
  { value: 'worn', label: 'Most worn' },
]

const weatherOptions = [
  {
    value: 'hot',
    label: 'Hot',
    icon: <SunIcon size={15} className="flex" />,
    hint: 'Above 30 °C: linen and open knit',
  },
  { value: 'mild', label: 'Mild', icon: <CloudSunIcon size={15} className="flex" /> },
  { value: 'cold', label: 'Cold', icon: <SnowflakeIcon size={15} className="flex" /> },
  { value: 'rainy', label: 'Rainy', icon: <CloudRainIcon size={15} className="flex" /> },
]

export function ControlsSection() {
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [size, setSize] = useState<'small' | 'medium' | 'large'>('medium')
  const [sort, setSort] = useState<string | null>('recent')
  const [showRetired, setShowRetired] = useState(false)
  const [weather, setWeather] = useState<string[]>(['hot'])
  const [rating, setRating] = useState<number | null>(4)
  const [waist, setWaist] = useState(88)
  return (
    <Section title="Controls">
      <Row>
        <SegmentedControl
          aria-label="View"
          options={viewOptions}
          value={view}
          onValueChange={setView}
        />
        <SegmentedControl
          aria-label="Size"
          iconOnly
          options={sizeOptions}
          value={size}
          onValueChange={setSize}
        />
        <Checkbox label="Show retired" checked={showRetired} onCheckedChange={setShowRetired} />
        <div className="w-44">
          <Select options={sortOptions} value={sort} onValueChange={setSort} />
        </div>
      </Row>
      <ChipGroup
        aria-label="Weather"
        options={weatherOptions}
        value={weather}
        onValueChange={setWeather}
      />
      <Row>
        <Chip icon={<Plus size={12} />}>Linen</Chip>
        <Chip pressed icon={<X size={12} />}>
          Date night
        </Chip>
      </Row>
      <Row>
        <RatingInput value={rating} onValueChange={setRating} aria-label="Rating" />
        <Stars value={rating ?? undefined} />
      </Row>
      <div className="w-72">
        <Slider
          label="Waist"
          value={waist}
          onValueChange={setWaist}
          min={60}
          max={130}
          format={(value) => `${value} cm`}
        />
      </div>
      <Separator />
      <Tabs defaultValue="photos">
        <TabsList>
          <Tab value="photos">Photos</Tab>
          <Tab value="details">Details</Tab>
          <Tab value="history">Wear history</Tab>
        </TabsList>
        <TabsPanel value="photos" className="text-sm text-muted-foreground">
          Photo gallery
        </TabsPanel>
        <TabsPanel value="details" className="text-sm text-muted-foreground">
          Fields
        </TabsPanel>
        <TabsPanel value="history" className="text-sm text-muted-foreground">
          Wear history
        </TabsPanel>
      </Tabs>
    </Section>
  )
}

export function FormSection() {
  return (
    <Section title="Form (React Hook Form + Zod)">
      <FormDemo />
    </Section>
  )
}

const demoWears = [
  { date: 'Mon 30 Nov', look: 'White Oxford, grey jeans' },
  { date: 'Thu 3 Dec', look: 'Navy linen shirt, beige trousers' },
]

function RevealDemo() {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1 text-sm">
        <li>Supima cotton</li>
        <li>AIRism</li>
      </ul>
      <Reveal open={open}>
        <ul className="flex flex-col gap-1 text-sm">
          <li>HEATTECH</li>
          <li>Extra Fine Merino</li>
        </ul>
      </Reveal>
      <div>
        <RevealToggle open={open} onOpenChange={setOpen}>
          {open ? 'Fewer lines' : 'All 4 lines'}
        </RevealToggle>
      </div>
    </div>
  )
}

export function SurfacesSection() {
  return (
    <Section title="Cards, lists, tables, alerts">
      <Card size="sm">
        <CardHeader>
          <CardTitle>White Oxford shirt</CardTitle>
          <CardDescription>Zara · worn 4 times</CardDescription>
          <CardAction>
            <IconButton icon={Ellipsis} label="More actions" />
          </CardAction>
        </CardHeader>
        <CardContent>
          <Progress value={64} aria-label="Share of tops" />
        </CardContent>
        <CardFooter>
          <Button size="sm">Wear today</Button>
        </CardFooter>
      </Card>
      <ItemGroup>
        <Item variant="outline" size="sm">
          <ItemContent>
            <ItemTitle>Linen trousers</ItemTitle>
            <ItemDescription>Fills the summer gap</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Badge tone="warning">Must</Badge>
          </ItemActions>
        </Item>
      </ItemGroup>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Look</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {demoWears.map((wear) => (
            <TableRow key={wear.date}>
              <TableCell>{wear.date}</TableCell>
              <TableCell>{wear.look}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <RevealDemo />
      <Alert>
        <Info />
        <AlertTitle>Stretch cotton</AlertTitle>
        <AlertDescription>Skip the dryer: heat wears out the elastane.</AlertDescription>
      </Alert>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Square />
          </EmptyMedia>
          <EmptyTitle>No looks yet</EmptyTitle>
          <EmptyDescription>Pick a few tags to generate outfits.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="sm">Generate</Button>
        </EmptyContent>
      </Empty>
    </Section>
  )
}
