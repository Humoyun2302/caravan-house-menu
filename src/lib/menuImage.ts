/** Deterministically pick the primary dish image from a dish_images list. */
export function pickPrimaryDishImage<
  T extends { is_primary: boolean; sort_order?: number; public_url?: string },
>(images: T[] | null | undefined): T | null {
  if (!images?.length) return null

  const primaries = images.filter((img) => img.is_primary === true)
  if (primaries.length === 1) return primaries[0]
  if (primaries.length > 1) {
    return [...primaries].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0] ?? null
  }

  // No primary flagged — do not invent one from arbitrary row order.
  return null
}
