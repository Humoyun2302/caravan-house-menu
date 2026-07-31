import { supabase } from '@/lib/supabase'
import { RESTAURANT_ID } from '@/lib/constants'
import type { Language } from '@/types/database'

export type TrackPayload = {
  restaurant_id?: string
  event_type: string
  dish_id?: string | null
  category_id?: string | null
  language?: Language | null
  metadata?: Record<string, unknown>
}

/** Fire-and-forget analytics insert. Never stores IP addresses. */
export async function trackEvent(payload: TrackPayload): Promise<void> {
  try {
    const { error } = await supabase.from('analytics_events').insert({
      restaurant_id: payload.restaurant_id || RESTAURANT_ID,
      event_type: payload.event_type,
      dish_id: payload.dish_id ?? null,
      category_id: payload.category_id ?? null,
      language: payload.language ?? null,
      metadata: payload.metadata ?? {},
    })
    if (error) console.warn('[analytics]', error.message)
  } catch (e) {
    console.warn('[analytics]', e)
  }
}
