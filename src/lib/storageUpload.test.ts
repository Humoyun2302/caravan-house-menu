import { describe, expect, it } from 'vitest'
import {
  buildDishImageStoragePath,
  buildRestaurantAssetStoragePath,
  getSafeImageExtension,
  isAllowedImageFile,
} from '@/lib/storageUpload'

describe('storageUpload', () => {
  it('maps unsafe names to safe extensions only', () => {
    expect(getSafeImageExtension('ChatGPT Image 1 авг. 2026 г., 16_08_56.png')).toBe('png')
    expect(getSafeImageExtension('photo.JPEG')).toBe('jpeg')
    expect(getSafeImageExtension('noext')).toBe('jpg')
    expect(getSafeImageExtension('x.gif')).toBe('jpg')
  })

  it('never embeds the original filename in dish paths', () => {
    const path = buildDishImageStoragePath(
      'a1111111-1111-4111-8111-111111111111',
      'a12c60aa-34e9-4a7e-8bc0-973a768b9598',
      'ChatGPT Image 1 авг. 2026 г., 16_08_56.png',
    )
    expect(path).toMatch(
      /^a1111111-1111-4111-8111-111111111111\/a12c60aa-34e9-4a7e-8bc0-973a768b9598\/[0-9a-f-]{36}\.png$/,
    )
    expect(path.includes('ChatGPT')).toBe(false)
    expect(path.includes('авг')).toBe(false)
    expect(path.includes(' ')).toBe(false)
  })

  it('builds safe restaurant asset paths', () => {
    const path = buildRestaurantAssetStoragePath(
      'a1111111-1111-4111-8111-111111111111',
      'logo',
      'Логотип (final).webp',
    )
    expect(path).toMatch(
      /^a1111111-1111-4111-8111-111111111111\/logo\/[0-9a-f-]{36}\.webp$/,
    )
  })

  it('validates MIME types', () => {
    expect(isAllowedImageFile(new File([], 'a.jpg', { type: 'image/jpeg' }))).toBe(true)
    expect(isAllowedImageFile(new File([], 'a.gif', { type: 'image/gif' }))).toBe(false)
  })
})
