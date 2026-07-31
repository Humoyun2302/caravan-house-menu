import { supabase } from '@/lib/supabase'

export async function writeAuditLog(
  restaurantId: string,
  actorId: string | null,
  action: string,
  entityType?: string,
  entityId?: string | null,
  details: Record<string, unknown> = {},
) {
  await supabase.from('admin_audit_logs').insert({
    restaurant_id: restaurantId,
    actor_id: actorId,
    action,
    entity_type: entityType ?? null,
    entity_id: entityId ?? null,
    details,
  })
}
