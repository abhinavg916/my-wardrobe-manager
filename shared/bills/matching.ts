/**
 * Matching a bill's line to a piece already in the closet or on the wishlist, by its code. Codes
 * are written inconsistently: case, spaces, and a size at the end on a bill ("4SHS047-03-M")
 * that the product page leaves off ("4shs047-03"). Two codes match when they're equal once
 * normalised, or when one is the other plus a size.
 */
import type { BillLine, Item } from '../model/schema.ts'

const normalise = (code: string) => code.toUpperCase().replace(/\s+/g, '')

/** A short size suffix: "-M", "-XL", "-34", "-UK10". */
const SIZE_SUFFIX = /^-[A-Z0-9]{1,5}$/

export function sameArticle(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false
  const [x, y] = [normalise(a), normalise(b)]
  if (x.length < 4 || y.length < 4) return false
  if (x === y) return true
  const [short, long] = x.length < y.length ? [x, y] : [y, x]
  return long.startsWith(short) && SIZE_SUFFIX.test(long.slice(short.length))
}

/** The piece a line already is: owned first, then on the wishlist. Retired pieces don't count. */
export function matchingItem(line: BillLine, items: readonly Item[]): Item | undefined {
  const matches = items.filter(
    (item) => item.status !== 'retired' && sameArticle(item.articleNo, line.articleNo),
  )
  return matches.find((item) => item.status !== 'wishlist') ?? matches[0]
}
