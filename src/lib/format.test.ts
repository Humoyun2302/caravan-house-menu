import { describe, expect, it } from 'vitest'
import { formatPrice, phoneHref } from './format'
import { cn } from './utils'

describe('formatPrice', () => {
  it('formats cents as USD', () => {
    expect(formatPrice(1799, 'USD')).toBe('$17.99')
    expect(formatPrice(749, 'USD')).toBe('$7.49')
  })
})

describe('phoneHref', () => {
  it('builds tel links', () => {
    expect(phoneHref('+1 440-575-5555')).toContain('tel:')
  })
})

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('a', false && 'b', 'c')).toContain('a')
    expect(cn('a', false && 'b', 'c')).toContain('c')
  })
})
