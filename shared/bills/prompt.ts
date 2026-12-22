/**
 * The brief Claude gets with a bill's pages: read every piece off the bill, then find each one
 * online by its code and describe it the way .claude/docs/catalog-curation.md asks (name, product
 * name, article number, colour from the photos, materials, seasons by fabric, the plain product
 * shot first, never a stand-in). Built when the bill is read, since it names the page files.
 *
 * The privacy section matters: the bill carries the customer's name and phone, staff names, the
 * invoice number and the payment, and db.json is public. The answer's schema has no field for
 * any of it (shared/bills/reading.ts), and the brief says never to repeat it, the summary included.
 */
import type { Brand, Category } from '../model/schema.ts'
import { COLOR_FAMILIES, SEASONS } from '../model/schema.ts'

export type BillPromptContext = {
  categories: readonly Category[]
  brands: readonly Brand[]
  /** How many page images the bill became (page-1.jpg … page-n.jpg). */
  pages: number
}

const list = (values: readonly string[]) => values.join(', ')
const section = (tag: string, lines: readonly string[]) => [`<${tag}>`, ...lines, `</${tag}>`]

/** Every page file the working directory holds, in order. */
export const billPageFiles = (pages: number) =>
  Array.from({ length: pages }, (_, index) => `page-${index + 1}.jpg`)

export function buildBillPrompt(ctx: BillPromptContext): string {
  const files = billPageFiles(ctx.pages)
  return [
    `You are cataloguing clothes a man in India bought in a shop, for his closet app. The shop's bill is in your working directory as ${files.length === 1 ? 'one image' : `${files.length} images`}: ${list(files)}. Read every page with the Read tool, then find each piece on it online and describe it.`,
    '',
    ...section('privacy', [
      "The bill has personal details: the customer's name and phone number, staff names, the invoice number, the payment, and the store's address and tax numbers. Never repeat any of them in your answer, the summary included.",
    ]),
    '',
    ...section('reading', [
      '1. A line is one piece bought: its description, its code (style and colour, often with the size at the end, e.g. "4SHS047-03-M"), the quantity and the rate.',
      '2. articleNo: the code without the size ("4SHS047-03"). size: the size from the code or the line ("M", "L", "34", "UK 10"), or null.',
      '3. price: the listed rate (MRP) of one piece in ₹, before discounts, coupons, points and taxes.',
      '4. Leave out lines that are not clothes, shoes or accessories to wear (carry bags, gift wrap, alterations, delivery).',
      '5. store: the shop\'s brand as the bill names it ("Snitch"). date: the bill\'s date as YYYY-MM-DD, or null.',
    ]),
    '',
    ...section('research', [
      "1. Find each piece by its code first: search the brand's official India site for it (product addresses and pages often contain the code), then Myntra, Amazon.in, Flipkart and AJIO. Open product pages, not just search results. Many retail sites refuse automated visits: try a site at most twice, then move on.",
      '2. Only accept a product page for the same piece in the same colour: the code, or the name and colour, must match. Never use a similar product or another colourway. When the piece cannot be found, keep its line from the bill with link null and imageUrls empty, and say so in note.',
      '3. link: the product page only, without tracking, ref, tag or utm parameters.',
      "4. imageUrls: direct image URLs from the retailer's own image CDN, the plain product shot first (the garment on its own), then up to three model or detail shots of the same piece.",
      '5. Read the composition on the page for materials and the fit from the page. Pick the colour from the photos, not just the colour name.',
    ]),
    '',
    ...section('output', [
      'Answer with the structured result only.',
      '- store, date, and summary: one or two sentences on how many pieces the bill has and how many you found online.',
      '- lines: one per piece, in the bill\'s order, each with name (short: colour + garment, plus the fit when it tells pieces apart, e.g. "Off-white linen-blend trousers"), productName (as the brand names it, in title case), brand, articleNo, size, quantity, price, link, category, colorFamily, colorName, colorHex (#rrggbb picked from the photo, or null), materials (lower-case fibres, e.g. ["linen", "viscose"]), fit, sleeve, pattern, tier, seasons, imageUrls and note.',
      `- brand: when it is one of these, write it exactly so: ${list(ctx.brands.map((brand) => brand.name))}.`,
      `- category: exactly one of ${list(ctx.categories.map((category) => category.name))}.`,
      `- colorFamily: one of ${list(COLOR_FAMILIES)}.`,
      `- seasons: every season the fabric suits, from ${list(SEASONS)}. Cotton tees and sneakers: all five. Linen, short-sleeve shirts and non-denim shorts: spring, summer, monsoon, autumn. Long-sleeve shirts and chinos: spring, summer, autumn, winter. Mid or dark denim, knits and overshirts: spring, autumn, winter. Wool and jackets: autumn, winter.`,
      '- tier: plain (everyday basics), comfort or premium, or null.',
      "- note: null when the piece was found; otherwise one sentence on what couldn't be confirmed.",
    ]),
  ].join('\n')
}
