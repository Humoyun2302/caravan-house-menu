const DEFAULT_LOCALE = 'en-US'

export function formatPrice(
  cents: number,
  currency = 'USD',
  locale = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '')

  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
  }

  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`
  }

  return phone
}

export function phoneHref(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return digits.length > 0 ? `tel:+${digits.startsWith('1') ? digits : `1${digits}`}` : `tel:${phone}`
}

export function smsHref(phone: string, body?: string): string {
  const href = phoneHref(phone)
  if (!body) {
    return href.replace('tel:', 'sms:')
  }
  return `${href.replace('tel:', 'sms:')}?body=${encodeURIComponent(body)}`
}
