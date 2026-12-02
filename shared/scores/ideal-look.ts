/**
 * A stylist's ideal look for a trip (TripLook.ideal) is described rather than owned, so to score
 * and prompt it like the owner's own looks its pieces become stand-in items: the category is
 * matched by name, the brand goes into the product name ("Loro Piana navy linen shirt"), and every
 * piece counts as premium. Pieces whose category no longer exists are skipped.
 */
import type { Category, IdealLook, Item } from '../model/schema.ts'

export function idealItems(ideal: IdealLook, categories: readonly Category[], key: string): Item[] {
  const byName = new Map(categories.map((category) => [category.name.toLowerCase(), category]))
  return ideal.pieces.flatMap((piece, index) => {
    const category = byName.get(piece.category.toLowerCase())
    if (!category) return []
    const item: Item = {
      id: `ideal-${key}-${index}`,
      name: piece.name,
      categoryId: category.id,
      productName: `${piece.brand} ${piece.name.charAt(0).toLowerCase()}${piece.name.slice(1)}`,
      colors: piece.colors,
      pattern: piece.pattern,
      materials: piece.materials,
      fit: piece.fit,
      sleeve: piece.sleeve,
      tier: 'premium',
      occasionIds: [],
      weather: [],
      seasons: [],
      tags: [],
      quantity: 1,
      status: 'active',
      attributes: {},
      imageIds: [],
      createdAt: '',
      updatedAt: '',
    }
    return [item]
  })
}
