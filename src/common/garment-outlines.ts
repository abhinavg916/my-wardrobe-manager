import type { CategoryGroup } from '#shared/model/schema.ts'

export type GarmentOutline =
  | 'tee'
  | 'polo'
  | 'shirt'
  | 'knit'
  | 'kurta'
  | 'jacket'
  | 'blazer'
  | 'trousers'
  | 'shorts'
  | 'sneaker'
  | 'dressShoe'
  | 'boot'
  | 'sandal'
  | 'underwear'
  | 'vest'
  | 'socks'
  | 'cap'
  | 'sunglasses'
  | 'bag'
  | 'belt'
  | 'watch'
  | 'hanger'

const LONG_SLEEVES = 'M9 3 5 4.2 2 17l2.1.5L6 9.5V21h12V9.5l1.9 8 2.1-.5-3-12.8L15 3'
const COLLAR = 'M9 3 8.4 5.8 11 7l1-1.6L13 7l2.6-1.2L15 3'

export const GARMENT_OUTLINES: Record<GarmentOutline, readonly string[]> = {
  tee: [
    'M9 3 4.5 4.6 2 8.6l2.9 1.6 1.6-1.4V21h11V8.8l1.6 1.4L22 8.6l-2.5-4L15 3c-.5 1.5-1.7 2.2-3 2.2S9.5 4.5 9 3Z',
  ],
  polo: [
    'M9 3 4.5 4.6 2 8.6l2.9 1.6 1.6-1.4V21h11V8.8l1.6 1.4L22 8.6l-2.5-4L15 3',
    COLLAR,
    'M12 5.4V9.5',
  ],
  shirt: [LONG_SLEEVES, COLLAR, 'M12 5.4V21'],
  knit: [
    `${LONG_SLEEVES}c-.5 1.4-1.7 2-3 2s-2.5-.6-3-2Z`,
    'M6 19.5h12',
    'M2.3 15.6l2.1.5',
    'M21.7 15.6l-2.1.5',
  ],
  kurta: [
    'M10 2.5 6 3.8 3 15l2 .5L7 8v14h10V8l2 7.5 2-.5-3-11.2-4-1.3Z',
    'M10 2.5V4h4V2.5',
    'M12 4v5',
  ],
  jacket: [
    LONG_SLEEVES,
    'M9 3c1 .9 2 1.4 3 1.4S14 3.9 15 3',
    'M12 4.4V21',
    'M8 14.5l1.4 2',
    'M16 14.5l-1.4 2',
  ],
  blazer: [
    LONG_SLEEVES,
    'M9 3l3 10 3-10',
    'M9 3 7.8 6.4l1.7.3-.4 1.6',
    'M15 3l1.2 3.4-1.7.3.4 1.6',
    'M12 15.5h.01',
  ],
  trousers: [
    'M6 2.5h12l1 19h-4.6L12 8.5 9.6 21.5H5Z',
    'M6 4.5h12',
    'M12 4.5v4',
    'M6.4 4.5c.3 1.5 1.3 2.4 2.8 2.6',
    'M17.6 4.5c-.3 1.5-1.3 2.4-2.8 2.6',
  ],
  shorts: ['M5.5 6.5h13L20 17.5h-6.2L12 12l-1.8 5.5H4Z', 'M5.5 8.5h13', 'M12 8.5V12'],
  sneaker: [
    'M2.5 17h19a1 1 0 0 0 1-1c0-1.6-1.2-2.8-2.7-3.1l-5-1.2L11 8H9.5c-.4 1-1.4 1.6-2.6 1.6S4.7 9 4.3 8H3.2a.7.7 0 0 0-.7.7Z',
    'M2.5 15h20',
    'M11.6 10.4l1.4-.8',
    'M13.2 11.8l1.4-.8',
  ],
  dressShoe: [
    'M2.5 16h18.5a1 1 0 0 0 1-1c0-1.4-1-2.4-2.4-2.7l-6.1-1.3L11 9.5H4a1.5 1.5 0 0 0-1.5 1.5Z',
    'M3 16v1.5h3.5V16',
    'M11 9.5c.6 1.6 1.8 2.2 2.5 2',
  ],
  boot: ['M6 3h6v9.5l6.5 2c1.5.4 2.5 1.6 2.5 3.1V20H6Z', 'M6 18h15', 'M12 6.5H6'],
  sandal: [
    'M3.5 15h17a1 1 0 0 1 0 2h-17a1 1 0 0 1 0-2Z',
    'M12 15c.4-2.8 2.3-4.5 4.6-4.5 2 0 3.4 1.6 3.6 4.5',
    'M6 15c.3-1.8 1.4-2.8 3-2.8',
  ],
  underwear: ['M3 7h18v3c-2.8.8-4.6 3-5.3 6.5H8.3C7.6 13 5.8 10.8 3 10Z', 'M3 9h18'],
  vest: ['M8 3h2c.3 2 1 3 2 3s1.7-1 2-3h2c0 2.5 1 4.5 2 5.5V21H6V8.5c1-1 2-3 2-5.5Z'],
  socks: ['M9 3h6v9l3.3 3.3a2.5 2.5 0 0 1-3.5 3.6l-4.6-4.4A4 4 0 0 1 9 11.6Z', 'M9 5.5h6'],
  cap: [
    'M4 15a7.5 7.5 0 0 1 15 0Z',
    'M19 15h2.5a.5.5 0 0 0 .4-.8c-.9-1.2-2.1-1.7-3.3-1.7',
    'M11.5 7.5c-1.4 2-2 4.5-2 7.5',
  ],
  sunglasses: [
    'M3 9h7.5v2.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z',
    'M13.5 9H21v2.5a3 3 0 0 1-3 3h-1.5a3 3 0 0 1-3-3Z',
    'M10.5 10c.9-.6 2.1-.6 3 0',
    'M3 9H1.5',
    'M21 9h1.5',
  ],
  bag: ['M5 8h14l1 13H4Z', 'M9 8V6a3 3 0 0 1 6 0v2'],
  belt: [
    'M2 10h13',
    'M2 14h13',
    'M19 10h3',
    'M19 14h3',
    'M15 8.5h4v7h-4Z',
    'M15 12h2.5',
    'M6.5 12h.01',
    'M9.5 12h.01',
  ],
  watch: [
    'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    'M9 7.8 9.6 3h4.8l.6 4.8',
    'M9 16.2l.6 4.8h4.8l.6-4.8',
    'M12 10v2l1.2 1',
  ],
  hanger: [
    'M10 5a2 2 0 1 1 2.8 1.83c-.5.22-.8.7-.8 1.24V9',
    'M12 9 3.6 15.1c-.6.44-.3 1.4.45 1.4h15.9c.75 0 1.05-.96.45-1.4L12 9Z',
  ],
}

const BY_NAME: [RegExp, GarmentOutline][] = [
  [/\bt-?shirt|\btee/, 'tee'],
  [/polo/, 'polo'],
  [/kurta/, 'kurta'],
  [/sweat|hood|knit|sweater|cardigan/, 'knit'],
  [/blazer|suit/, 'blazer'],
  [/jacket|coat|bomber/, 'jacket'],
  [/shirt/, 'shirt'],
  [/short|bermuda/, 'shorts'],
  [/boot/, 'boot'],
  [/sandal|slide|flip/, 'sandal'],
  [/formal|loafer|jutti|oxford|derby|brogue/, 'dressShoe'],
  [/sneaker|shoe|trainer/, 'sneaker'],
  [/sock/, 'socks'],
  [/vest|tank/, 'vest'],
  [/underwear|brief|trunk|boxer/, 'underwear'],
  [/cap|hat|beanie/, 'cap'],
  [/sunglass|glasses/, 'sunglasses'],
  [/bag|backpack/, 'bag'],
  [/belt/, 'belt'],
  [/watch/, 'watch'],
]

const BY_GROUP: Record<CategoryGroup, GarmentOutline> = {
  tops: 'tee',
  bottoms: 'trousers',
  outerwear: 'jacket',
  footwear: 'sneaker',
  innerwear: 'underwear',
  accessories: 'hanger',
}

export function garmentOutline(category?: { name: string; group: CategoryGroup }) {
  if (!category) return 'hanger'
  const name = category.name.toLowerCase()
  return BY_NAME.find(([pattern]) => pattern.test(name))?.[1] ?? BY_GROUP[category.group]
}
