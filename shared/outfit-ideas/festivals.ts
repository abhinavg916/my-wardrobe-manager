/**
 * Festivals the outfit generator dresses for: the Hindu, Sikh and Christian festivals most widely
 * kept in India, in calendar order. The list follows the Government of India's holidays for 2027
 * (DoPT O.M. 12/2/2023-JCA of 16 July 2026: the gazetted list and the restricted list), plus
 * Lohri, which isn't on it but is kept across the north. Regional new years (Ugadi, Gudi Padwa),
 * Karwa Chauth (kept by women), Bhai Dooj and Govardhan Puja (days of the Diwali week), Rath
 * Yatra and Guru Teg Bahadur's martyrdom day (not a day to dress up for) are left out.
 *
 * A festival stands in for the occasion: it brings its own mood, dress level, closet occasions and
 * setting, the season it falls in, and what the day asks of the clothes (its colours, covered
 * and modest at a place of worship, shoes that come off at the door, no black at a puja, white
 * for Holi, quiet colours for Good Friday). Customs are as stylists and the faiths' own
 * guidance put them for a man dressing in India: gurdwaras ask for a covered head (a cloth, not
 * a cap), modest clothes and shoes left at the door; a Holi guide says white cotton you don't
 * mind staining; Diwali guides say jewel tones in natural fibres.
 *
 * Dates are DoPT's for Delhi in 2027 (a lunar festival can fall a day apart elsewhere); add the
 * next year's when DoPT publishes them each July. Fixed festivals give their month and day only.
 * A festival without a listed date still works; it just isn't suggested as coming up.
 */
import { meanBy, minBy } from 'es-toolkit'
import { addDays, daysBetween } from '../calendar/dates.ts'
import type { ColorFamily, Season } from '../model/schema.ts'
import { capitalise, isAccent } from '../stylist/context.ts'
import type { GarmentProfile } from '../stylist/garment.ts'
import { piece } from '../stylist/garment.ts'
import type { LookPieces } from '../stylist/look-search.ts'
import type { LookReason } from '../stylist/scoring.ts'
import type { IdeaOccasion } from './tags.ts'

export type Faith = 'hindu' | 'sikh' | 'christian'

const FAITH_LABELS: Record<Faith, string> = { hindu: 'Hindu', sikh: 'Sikh', christian: 'Christian' }

export type IdeaFestival = IdeaOccasion & {
  faiths: readonly Faith[]
  /** YYYY-MM-DD as DoPT lists them, or MM-DD every year for a fixed festival. */
  dates: readonly string[]
  /** The months it usually falls in (January is 1), for when no date is listed. */
  months: readonly number[]
  season: Season
  /** Its own colours, and how a reason names them ("Diwali's jewel tones"). */
  colours: readonly ColorFamily[]
  palette: string
  /** Quieter colours that suit it too (an ivory kurta at Diwali), without a reason of their own. */
  neutrals?: readonly ColorFamily[]
  /** What to wear, in a line, for the tag's hint. */
  wear: string
  /**
   * Relaxed enough for shorts, joggers, graphic tees and ripped denim, and for a cap or
   * sunglasses (Holi, kite flying); every other festival leaves accessories off.
   */
  casual?: boolean
  /** At a place of worship. */
  worship?: boolean
  /** Where shoes come off, so slip-ons help: "gurdwara", "temple", "pandal". */
  shoesOff?: string
  /** Many keep black away from it: never a black top, and a black layer counts against. */
  noBlack?: boolean
  /** An open flame nearby ("diyas", "bonfire"): no synthetic top or layer, which melts. */
  flame?: string
  /** Holi: a white top to show the colour, no layer; leather and good pieces stay at home. */
  colourPlay?: boolean
  /** Hours of dancing (garba): no layer. */
  dance?: boolean
  /** Good Friday: solid, quiet colours only. */
  sober?: boolean
  /** A light palette suits it. */
  light?: boolean
  /** Kurtas and juttis join the look. */
  ethnic?: boolean
}

const GURDWARA_COLOURS: readonly ColorFamily[] = ['white', 'cream', 'orange', 'navy', 'blue']
const GURDWARA_PALETTE = "the gurdwara's white, kesri and blue"

export const IDEA_FESTIVALS: Readonly<Record<string, IdeaFestival>> = {
  lohri: {
    label: 'Lohri',
    faiths: ['sikh', 'hindu'],
    dates: ['01-13'],
    months: [1],
    season: 'winter',
    type: 'party',
    phrase: 'Lohri',
    formality: 2.8,
    occasions: ['ethnic', 'party', 'events'],
    saveAs: 'party',
    setting: 'a bonfire in a Punjabi courtyard on a cold January night, with dhol and bhangra',
    colours: ['red', 'yellow', 'orange', 'green'],
    palette: "Lohri's bright Punjabi colours",
    wear: 'A bright kurta, or a warm knit with a layer for the bonfire; nothing synthetic near the fire',
    flame: 'bonfire',
    ethnic: true,
  },
  'makar-sankranti': {
    label: 'Makar Sankranti',
    faiths: ['hindu'],
    dates: ['2027-01-14'],
    months: [1],
    season: 'winter',
    type: 'street',
    phrase: 'Makar Sankranti',
    formality: 2.3,
    occasions: ['casual', 'ethnic', 'weekend'],
    saveAs: 'casual',
    setting: 'a rooftop full of kites under a clear January sky',
    colours: ['yellow', 'orange'],
    palette: "Sankranti's sunny yellow",
    neutrals: ['white', 'cream'],
    wear: 'Easy clothes for a day of kites on the roof (and Pongal): yellow or white, a cap and sunglasses',
    casual: true,
    ethnic: true,
  },
  'guru-gobind-singh': {
    label: 'Guru Gobind Singh Gurpurab',
    faiths: ['sikh'],
    dates: ['2027-01-15'],
    months: [12, 1],
    season: 'winter',
    type: 'everyday',
    phrase: 'Guru Gobind Singh Gurpurab',
    formality: 3,
    occasions: ['ethnic', 'events', 'smart casual'],
    saveAs: 'events',
    setting: 'a gurdwara courtyard in soft winter light, his head covered with a cloth',
    colours: GURDWARA_COLOURS,
    palette: GURDWARA_PALETTE,
    wear: 'Modest and covered: a kurta or a plain shirt, full-length trousers, slip-ons you leave at the door and a cloth for your head',
    worship: true,
    shoesOff: 'gurdwara',
    ethnic: true,
  },
  'vasant-panchami': {
    label: 'Vasant Panchami',
    faiths: ['hindu'],
    dates: ['2027-02-11'],
    months: [1, 2],
    season: 'spring',
    type: 'everyday',
    phrase: 'Vasant Panchami',
    formality: 2.8,
    occasions: ['ethnic', 'events', 'smart casual'],
    saveAs: 'events',
    setting: 'a sunlit courtyard with mustard flowers, set for Saraswati puja',
    colours: ['yellow'],
    palette: "Basant's yellow",
    neutrals: ['white', 'cream'],
    wear: 'Yellow, the colour of Basant and Saraswati puja: a yellow kurta, or a yellow shirt or knit with light trousers',
    noBlack: true,
    ethnic: true,
  },
  'maha-shivratri': {
    label: 'Maha Shivratri',
    faiths: ['hindu'],
    dates: ['2027-03-06'],
    months: [2, 3],
    season: 'spring',
    type: 'everyday',
    phrase: 'Maha Shivratri',
    formality: 2.8,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'a temple lit with oil lamps during the night-long vigil',
    colours: ['white', 'cream'],
    palette: "Shivratri's white",
    wear: 'Simple, light and covered for a night at the temple: white or cream, and slip-ons for the temple steps',
    worship: true,
    shoesOff: 'temple',
    noBlack: true,
    light: true,
    ethnic: true,
  },
  holi: {
    label: 'Holi',
    faiths: ['hindu'],
    dates: ['2027-03-23'],
    months: [3],
    season: 'spring',
    type: 'street',
    phrase: 'Holi',
    formality: 1.8,
    occasions: ['casual', 'weekend'],
    saveAs: 'casual',
    setting: 'a courtyard in clouds of gulal in the late-morning sun',
    colours: ['white', 'cream'],
    palette: "Holi's white",
    wear: "White you don't mind staining: an old white tee or kurta, light shorts or trousers, slides or old canvas shoes; leather, suede and your best pieces stay home",
    casual: true,
    colourPlay: true,
    ethnic: true,
  },
  'good-friday': {
    label: 'Good Friday',
    faiths: ['christian'],
    dates: ['2027-03-26'],
    months: [3, 4],
    season: 'spring',
    type: 'everyday',
    phrase: 'Good Friday',
    formality: 3.2,
    occasions: ['formal', 'office', 'smart casual', 'events'],
    saveAs: 'events',
    setting: 'a quiet church at the afternoon service',
    colours: ['black', 'navy', 'grey', 'white'],
    palette: "Good Friday's quiet black, navy, grey and white",
    wear: 'Quiet and sober for the service: solid black, navy, grey or white, a collared shirt and full-length trousers',
    worship: true,
    sober: true,
  },
  easter: {
    label: 'Easter',
    faiths: ['christian'],
    dates: ['2027-03-28'],
    months: [3, 4],
    season: 'spring',
    type: 'everyday',
    phrase: 'Easter',
    formality: 3,
    occasions: ['smart casual', 'events', 'everyday'],
    saveAs: 'events',
    setting: 'a church garden after the Easter Sunday service, on a spring morning',
    colours: ['pink', 'blue', 'yellow', 'green'],
    palette: "Easter's spring pastels",
    neutrals: ['white', 'cream', 'beige'],
    wear: 'Sunday best in spring pastels: a light shirt or knit polo, chinos and loafers',
    worship: true,
    light: true,
  },
  vaisakhi: {
    label: 'Vaisakhi',
    faiths: ['sikh', 'hindu'],
    dates: ['2027-04-14'],
    months: [4],
    season: 'summer',
    type: 'everyday',
    phrase: 'Vaisakhi',
    formality: 2.7,
    occasions: ['ethnic', 'events', 'casual'],
    saveAs: 'events',
    setting: 'a harvest mela among golden wheat fields, with bhangra and dhol',
    colours: ['yellow', 'orange'],
    palette: "Vaisakhi's golden yellow and kesri",
    neutrals: ['white', 'cream'],
    wear: 'Bright and breathable for April: a yellow or kesri kurta, or a light shirt, with juttis; cover your head at the gurdwara',
    shoesOff: 'gurdwara',
    ethnic: true,
  },
  'ram-navami': {
    label: 'Ram Navami',
    faiths: ['hindu'],
    dates: ['2027-04-15'],
    months: [3, 4],
    season: 'summer',
    type: 'everyday',
    phrase: 'Ram Navami',
    formality: 2.8,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'a temple courtyard hung with saffron flags',
    colours: ['orange', 'yellow'],
    palette: "Ram Navami's saffron and yellow",
    neutrals: ['white', 'cream'],
    wear: 'Light cotton for the April heat in saffron, yellow or white: a kurta or a linen shirt, and slip-ons for the temple',
    worship: true,
    shoesOff: 'temple',
    noBlack: true,
    ethnic: true,
  },
  'raksha-bandhan': {
    label: 'Raksha Bandhan',
    faiths: ['hindu'],
    dates: ['2027-08-17'],
    months: [8],
    season: 'monsoon',
    type: 'everyday',
    phrase: 'Raksha Bandhan',
    formality: 2.8,
    occasions: ['ethnic', 'events', 'smart casual'],
    saveAs: 'events',
    setting: 'a family living room with rakhi thalis, in soft monsoon light',
    colours: ['pink', 'yellow', 'blue', 'green', 'orange'],
    palette: 'a fresh, festive colour',
    neutrals: ['white', 'cream'],
    wear: 'A light, festive kurta or a smart shirt for the family: soft pastels or a bright colour, in breathable cotton or linen',
    noBlack: true,
    ethnic: true,
  },
  janmashtami: {
    label: 'Janmashtami',
    faiths: ['hindu'],
    dates: ['2027-08-25'],
    months: [8, 9],
    season: 'monsoon',
    type: 'everyday',
    phrase: 'Janmashtami',
    formality: 2.8,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'a temple decorated with flowers and lamps for Krishna at midnight',
    colours: ['yellow', 'blue'],
    palette: "Krishna's yellow and peacock blue",
    neutrals: ['white', 'cream', 'navy'],
    wear: "Krishna's pitambar yellow or peacock blue: a kurta or a shirt, full-length trousers and slip-ons for the temple",
    worship: true,
    shoesOff: 'temple',
    noBlack: true,
    ethnic: true,
  },
  'ganesh-chaturthi': {
    label: 'Ganesh Chaturthi',
    faiths: ['hindu'],
    dates: ['2027-09-04'],
    months: [8, 9],
    season: 'monsoon',
    type: 'everyday',
    phrase: 'Ganesh Chaturthi',
    formality: 2.8,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'a Ganpati pandal with marigolds and dhol-tasha on a monsoon evening',
    colours: ['red', 'orange', 'yellow'],
    palette: "Ganpati's red, saffron and yellow",
    neutrals: ['white', 'cream'],
    wear: 'Red, saffron or yellow cotton that copes with the monsoon and a procession: a kurta, or a shirt and trousers you can walk in, and slip-ons for the pandal',
    shoesOff: 'pandal',
    noBlack: true,
    ethnic: true,
  },
  onam: {
    label: 'Onam',
    faiths: ['hindu'],
    dates: ['2027-09-12'],
    months: [8, 9],
    season: 'monsoon',
    type: 'everyday',
    phrase: 'Onam',
    formality: 2.8,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'a Kerala home with a flower pookalam and a sadhya on banana leaves',
    colours: ['cream', 'white', 'yellow'],
    palette: "Onam's off-white and gold",
    neutrals: ['beige'],
    wear: 'Off-white with a touch of gold, like a kasavu mundu: a cream kurta or a linen shirt with light trousers',
    noBlack: true,
    light: true,
    ethnic: true,
  },
  navratri: {
    label: 'Navratri',
    faiths: ['hindu'],
    dates: [],
    months: [9, 10],
    season: 'autumn',
    type: 'everyday',
    phrase: 'a Navratri garba night',
    formality: 3,
    occasions: ['ethnic', 'party', 'events'],
    saveAs: 'party',
    setting: 'a garba ground strung with lights, dandiya sticks in hand',
    colours: ['red', 'yellow', 'orange', 'green', 'pink', 'purple', 'blue'],
    palette: "Navratri's bright colours",
    neutrals: ['white', 'cream', 'multi'],
    dance: true,
    wear: 'Bright and easy to dance in: a kediyu or a colourful kurta, or a light shirt and comfortable trousers, with juttis or loafers for the garba',
    noBlack: true,
    ethnic: true,
  },
  'durga-puja': {
    label: 'Durga Puja',
    faiths: ['hindu'],
    dates: ['2027-10-06', '2027-10-07', '2027-10-08'],
    months: [9, 10],
    season: 'autumn',
    type: 'everyday',
    phrase: 'Durga Puja',
    formality: 3,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'a Kolkata pandal at night, with dhak drums and lights',
    colours: ['red', 'white'],
    palette: "Durga Puja's red and white",
    neutrals: ['cream', 'yellow'],
    wear: 'A panjabi with a dhoti or trousers in red, white or cream, and comfortable slip-ons for a night of pandal hopping',
    shoesOff: 'pandal',
    noBlack: true,
    ethnic: true,
  },
  dussehra: {
    label: 'Dussehra',
    faiths: ['hindu'],
    dates: ['2027-10-09'],
    months: [9, 10],
    season: 'autumn',
    type: 'everyday',
    phrase: 'Dussehra',
    formality: 3,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'an open ground at dusk as the Ravan effigy burns',
    colours: ['red', 'orange', 'yellow'],
    palette: "Dussehra's red, saffron and gold",
    neutrals: ['cream', 'white'],
    wear: 'A festive kurta, or a rich-coloured shirt with a layer for the evening; shoes you can stand in for the Ravan dahan',
    noBlack: true,
    ethnic: true,
  },
  diwali: {
    label: 'Diwali',
    faiths: ['hindu'],
    dates: ['2027-10-29'],
    months: [10, 11],
    season: 'autumn',
    type: 'party',
    phrase: 'Diwali',
    formality: 3.3,
    occasions: ['ethnic', 'events', 'party'],
    saveAs: 'events',
    setting: 'a home glowing with diyas and marigolds on Diwali night',
    colours: ['red', 'green', 'purple', 'navy', 'yellow'],
    palette: "Diwali's jewel tones",
    neutrals: ['cream', 'white', 'beige'],
    wear: 'Your richest piece in jewel tones (maroon, emerald, navy, gold): a silk kurta with a Nehru jacket, or a rich shirt with tailored trousers and juttis or loafers; natural fibres near the diyas',
    flame: 'diyas',
    noBlack: true,
    ethnic: true,
  },
  'bandi-chhor-divas': {
    label: 'Bandi Chhor Divas',
    faiths: ['sikh'],
    dates: ['2027-10-29'],
    months: [10, 11],
    season: 'autumn',
    type: 'everyday',
    phrase: 'Bandi Chhor Divas',
    formality: 3,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting:
      'the Golden Temple lit with lamps and fireworks at night, his head covered with a cloth',
    colours: GURDWARA_COLOURS,
    palette: GURDWARA_PALETTE,
    wear: 'Modest and covered for the gurdwara lights: a kurta or a plain shirt, full-length trousers, slip-ons and a cloth for your head; natural fibres near the lamps',
    worship: true,
    shoesOff: 'gurdwara',
    flame: 'lamps',
    ethnic: true,
  },
  chhath: {
    label: 'Chhath Puja',
    faiths: ['hindu'],
    dates: ['2027-11-04'],
    months: [10, 11],
    season: 'autumn',
    type: 'everyday',
    phrase: 'Chhath Puja',
    formality: 2.8,
    occasions: ['ethnic', 'events'],
    saveAs: 'events',
    setting: 'a river ghat at sunset, with offerings to the sun',
    colours: ['yellow', 'orange', 'red'],
    palette: "Chhath's yellow, saffron and red",
    neutrals: ['white', 'cream'],
    wear: 'Simple cotton in yellow, saffron or white for the ghat at sunset and dawn: a kurta or a plain shirt, and slip-ons for the riverbank',
    worship: true,
    shoesOff: 'ghat',
    noBlack: true,
    ethnic: true,
  },
  'guru-nanak': {
    label: 'Guru Nanak Gurpurab',
    faiths: ['sikh'],
    dates: ['2027-11-14'],
    months: [11],
    season: 'autumn',
    type: 'everyday',
    phrase: 'Guru Nanak Gurpurab',
    formality: 3,
    occasions: ['ethnic', 'events', 'smart casual'],
    saveAs: 'events',
    setting: 'a gurdwara lit for Gurpurab, with kirtan and langar, his head covered with a cloth',
    colours: GURDWARA_COLOURS,
    palette: GURDWARA_PALETTE,
    wear: 'Modest and covered for the gurdwara and the nagar kirtan: a kurta or a plain shirt, full-length trousers, slip-ons and a cloth for your head',
    worship: true,
    shoesOff: 'gurdwara',
    ethnic: true,
  },
  'christmas-eve': {
    label: 'Christmas Eve',
    faiths: ['christian'],
    dates: ['12-24'],
    months: [12],
    season: 'winter',
    type: 'date',
    phrase: 'Christmas Eve',
    formality: 3.3,
    occasions: ['smart casual', 'events', 'evening out', 'party'],
    saveAs: 'events',
    setting: 'a candle-lit church at midnight Mass, then a late dinner',
    colours: ['red', 'green'],
    palette: 'Christmas red and green',
    neutrals: ['navy', 'cream', 'white'],
    wear: 'Deep, festive tones for midnight Mass and dinner: a burgundy or forest-green knit or a smart shirt, a jacket, dark trousers and leather shoes',
    worship: true,
  },
  christmas: {
    label: 'Christmas',
    faiths: ['christian'],
    dates: ['12-25'],
    months: [12],
    season: 'winter',
    type: 'everyday',
    phrase: 'Christmas',
    formality: 2.9,
    occasions: ['smart casual', 'events', 'party'],
    saveAs: 'events',
    setting: 'a home with a lit Christmas tree, set for a family lunch',
    colours: ['red', 'green'],
    palette: 'Christmas red and green',
    neutrals: ['cream', 'white', 'navy'],
    wear: 'Festive and relaxed for a family lunch: a red, green or cream knit, or a festive shirt, with chinos',
  },
}

// ---------------------------------------------------------------------------------------------
// When

/** The festival's next date on or after `today`, if one is known. */
export function nextFestivalDate(festival: IdeaFestival, today: string): string | undefined {
  const year = Number(today.slice(0, 4))
  const candidates = festival.dates.flatMap((date) =>
    date.length === 5 ? [`${year}-${date}`, `${year + 1}-${date}`] : [date],
  )
  return minBy(
    candidates.filter((date) => date >= today),
    (date) => daysBetween(today, date),
  )
}

/** The next festivals within `days` of today, soonest first, at most `limit`. */
export function upcomingFestivals(today: string, days = 14, limit = 2): string[] {
  const until = addDays(today, days)
  return Object.entries(IDEA_FESTIVALS)
    .flatMap(([key, festival]) => {
      const date = nextFestivalDate(festival, today)
      return date && date <= until ? [{ key, date }] : []
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit)
    .map(({ key }) => key)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function whenText(festival: IdeaFestival, today: string) {
  const date = nextFestivalDate(festival, today)
  if (!date) return festival.months.map((month) => MONTHS[month - 1]).join(' or ')
  const away = daysBetween(today, date)
  if (away === 0) return 'Today'
  if (away === 1) return 'Tomorrow'
  const [year, month, day] = date.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1)).getUTCDay()]
  const sameYear = date.slice(0, 4) === today.slice(0, 4)
  return `${weekday} ${day} ${MONTHS[(month ?? 1) - 1]}${sameYear ? '' : ` ${year}`}`
}

/** "Fri 29 Oct 2027 · Hindu. Your richest piece in jewel tones…" */
export function festivalHint(festival: IdeaFestival, today: string) {
  const faiths = festival.faiths.map((faith) => FAITH_LABELS[faith]).join(' and ')
  return `${whenText(festival, today)} · ${faiths}. ${festival.wear}.`
}

// ---------------------------------------------------------------------------------------------
// What the day asks of the clothes

const cap = capitalise
const worn = (p: GarmentProfile) => p.slot === 'top' || p.slot === 'layer' || p.slot === 'bottom'
const upper = (p: GarmentProfile) => p.slot === 'top' || p.slot === 'layer'
const words = (p: GarmentProfile) =>
  `${p.item.name} ${p.item.productName ?? ''} ${p.item.tags.join(' ')}`
const ripped = (p: GarmentProfile) => /ripped|distressed|destroyed|knee[- ]rip/i.test(words(p))
const slipsOn = (p: GarmentProfile) =>
  p.specialist === 'ethnic' ||
  p.shoe === 'loafer' ||
  p.shoe === 'sandal' ||
  /slip-on|slip on/i.test(words(p))
const stains = (p: GarmentProfile) => p.texture === 'suede' || p.texture === 'leather'
/** Too casual for a festival that isn't: shorts, joggers, graphic tees, ripped denim. */
const tooCasual = (p: GarmentProfile) =>
  p.bottom === 'shorts' || p.bottom === 'joggers' || p.item.pattern === 'graphic' || ripped(p)
/** Verb agreement for a piece: "the juttis come off", "the kurta comes off". */
const agree = (p: GarmentProfile, one: string, many: string) => (p.noun.endsWith('s') ? many : one)
const printed = (p: GarmentProfile) => p.item.pattern === 'printed' || p.item.pattern === 'graphic'

/** One of the festival's own colours (a pastel for a light festival like Easter). */
const signature = (festival: IdeaFestival, p: GarmentProfile) =>
  p.family !== undefined &&
  festival.colours.includes(p.family) &&
  !(festival.light && p.value < 0.55)
const quiet = (festival: IdeaFestival, p: GarmentProfile) =>
  p.family !== undefined && (festival.neutrals ?? []).includes(p.family)

/** Added to a piece's quick score, so the candidates suit the festival. */
export function festivalBoost(festival: IdeaFestival, p: GarmentProfile): number {
  let boost = 0
  if (worn(p) && signature(festival, p)) boost += p.slot === 'bottom' ? 0.4 : 1.2
  else if (worn(p) && quiet(festival, p)) boost += p.slot === 'bottom' ? 0.2 : 0.4
  if (festival.ethnic && p.specialist === 'ethnic') boost += 1.5
  if (festival.shoesOff && p.slot === 'shoes' && slipsOn(p)) boost += 0.8
  if (!festival.casual && worn(p) && tooCasual(p)) boost -= 2
  if (festival.noBlack && upper(p) && p.family === 'black') boost -= 1
  if (festival.flame && upper(p) && p.fabric?.blend === 'synthetic') boost -= 2
  if (festival.light && worn(p)) boost += p.value >= 0.7 ? 0.6 : p.value <= 0.3 ? -0.4 : 0
  if (festival.sober && worn(p) && (isAccent(p.family, p.group) || printed(p))) boost -= 1.5
  if (festival.colourPlay) {
    if (p.slot === 'shoes' && stains(p)) boost -= 1.5
    if (p.item.tier === 'premium') boost -= 0.6
  }
  return boost
}

/** The festival's reasons for a look, or undefined when the look doesn't suit it. */
export function festivalJudge(festival: IdeaFestival, look: LookPieces): LookReason[] | undefined {
  const { layer, top, bottom, shoes } = look
  const clothes = layer ? [top, layer, bottom] : [top, bottom]
  if (!festival.casual && clothes.some(tooCasual)) return undefined
  if (festival.colourPlay && (layer || top.value < 0.75 || shoes.texture === 'suede'))
    return undefined
  if (festival.dance && layer) return undefined
  if (festival.noBlack && top.family === 'black') return undefined
  if (festival.flame && clothes.some((p) => upper(p) && p.fabric?.blend === 'synthetic'))
    return undefined
  if (festival.sober && clothes.some((p) => isAccent(p.family, p.group) || printed(p)))
    return undefined

  const notes: LookReason[] = []
  const festive = clothes.find((p) => signature(festival, p))
  if (festive)
    notes.push({
      parameter: 'colour',
      score: 0.7,
      text: `${cap(piece(festive))} ${agree(festive, 'brings', 'bring')} ${festival.palette}`,
    })
  else if (!clothes.some((p) => quiet(festival, p)))
    notes.push({ parameter: 'colour', score: -0.25, text: `Nothing in ${festival.palette}` })
  const traditional = [...clothes, shoes].find((p) => p.specialist === 'ethnic')
  if (traditional)
    notes.push({
      parameter: 'aesthetic',
      score: 0.5,
      text: `${cap(piece(traditional))} ${agree(traditional, 'brings', 'bring')} a traditional touch to ${festival.phrase}`,
    })
  if (festival.shoesOff && slipsOn(shoes))
    notes.push({
      parameter: 'footwear',
      score: 0.35,
      text: `${cap(piece(shoes))} ${agree(shoes, 'comes', 'come')} off easily at the ${festival.shoesOff}`,
    })
  if (festival.noBlack && layer?.family === 'black')
    notes.push({ parameter: 'colour', score: -0.6, text: `Many avoid black at ${festival.label}` })
  if (festival.flame)
    notes.push({
      parameter: 'fabric',
      score: 0.2,
      text: `Natural fibres near the ${festival.flame}`,
    })
  if (festival.colourPlay && stains(shoes))
    notes.push({
      parameter: 'footwear',
      score: -0.5,
      text: `Colour stains ${piece(shoes)}; slides or old canvas shoes are safer`,
    })
  if (festival.sober)
    notes.push({ parameter: 'colour', score: 0.4, text: 'Quiet, solid colours for the service' })
  if (festival.light && meanBy(clothes, (p) => p.value) >= 0.6)
    notes.push({ parameter: 'colour', score: 0.3, text: `A light palette for ${festival.phrase}` })
  return notes
}
