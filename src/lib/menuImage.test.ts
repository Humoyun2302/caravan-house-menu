import { describe, expect, it } from 'vitest'
import { pickPrimaryDishImage } from '@/lib/menuImage'

describe('pickPrimaryDishImage', () => {
  it('returns the sole primary image', () => {
    const images = [
      { is_primary: false, sort_order: 0, public_url: '/a.webp' },
      { is_primary: true, sort_order: 1, public_url: '/b.webp' },
    ]
    expect(pickPrimaryDishImage(images)?.public_url).toBe('/b.webp')
  })

  it('does not fall back to array[0] when no primary exists', () => {
    const images = [
      { is_primary: false, sort_order: 0, public_url: '/a.webp' },
      { is_primary: false, sort_order: 1, public_url: '/b.webp' },
    ]
    expect(pickPrimaryDishImage(images)).toBeNull()
  })

  it('picks lowest sort_order when multiple primaries exist', () => {
    const images = [
      { is_primary: true, sort_order: 2, public_url: '/newer.webp' },
      { is_primary: true, sort_order: 0, public_url: '/older.webp' },
    ]
    expect(pickPrimaryDishImage(images)?.public_url).toBe('/older.webp')
  })

  it('handles empty input', () => {
    expect(pickPrimaryDishImage([])).toBeNull()
    expect(pickPrimaryDishImage(null)).toBeNull()
    expect(pickPrimaryDishImage(undefined)).toBeNull()
  })
})
