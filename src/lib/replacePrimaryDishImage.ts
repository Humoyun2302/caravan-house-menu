import { supabase } from '@/lib/supabase'
import {
  DISH_IMAGES_BUCKET,
  removeStorageObject,
  uploadDishImage,
} from '@/lib/storageUpload'

export type ExistingDishImage = {
  id: string
  storage_path: string | null
  public_url: string
  is_primary: boolean
}

export type ReplacePrimaryResult =
  | {
      ok: true
      image: {
        id: string
        storagePath: string
        publicUrl: string
      }
      removed: ExistingDishImage[]
    }
  | {
      ok: false
      error: string
      code?: 'unsupported_type' | 'upload_failed' | 'db_failed'
    }

/**
 * Safely replace a dish's primary image.
 * Uploads first; only removes the previous primary after the new DB row is primary.
 */
export async function replacePrimaryDishImage(params: {
  restaurantId: string
  dishId: string
  file: File
  altText?: string | null
}): Promise<ReplacePrimaryResult> {
  const { restaurantId, dishId, file } = params
  const altText = params.altText ?? file.name

  const { data: existingRows, error: loadError } = await supabase
    .from('dish_images')
    .select('id, storage_path, public_url, is_primary')
    .eq('restaurant_id', restaurantId)
    .eq('dish_id', dishId)
    .eq('is_primary', true)

  if (loadError) {
    return { ok: false, error: loadError.message, code: 'db_failed' }
  }

  const previousPrimaries = (existingRows || []) as ExistingDishImage[]

  const uploaded = await uploadDishImage({ restaurantId, dishId, file })
  if (!uploaded.ok) {
    return {
      ok: false,
      error: uploaded.error,
      code: uploaded.code,
    }
  }

  const cleanupUploadedFile = async () => {
    await removeStorageObject(DISH_IMAGES_BUCKET, uploaded.storagePath)
  }

  // Demote existing primaries before inserting the new primary (unique index safe).
  if (previousPrimaries.length > 0) {
    const { error: demoteError } = await supabase
      .from('dish_images')
      .update({ is_primary: false })
      .eq('restaurant_id', restaurantId)
      .eq('dish_id', dishId)
      .eq('is_primary', true)

    if (demoteError) {
      await cleanupUploadedFile()
      return { ok: false, error: demoteError.message, code: 'db_failed' }
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('dish_images')
    .insert({
      restaurant_id: restaurantId,
      dish_id: dishId,
      storage_path: uploaded.storagePath,
      public_url: uploaded.publicUrl,
      alt_text: altText,
      is_primary: true,
      sort_order: 0,
    })
    .select('id')
    .single()

  if (insertError || !inserted) {
    // Restore previous primary if we demoted it.
    if (previousPrimaries[0]) {
      await supabase
        .from('dish_images')
        .update({ is_primary: true })
        .eq('id', previousPrimaries[0].id)
        .eq('restaurant_id', restaurantId)
    }
    await cleanupUploadedFile()
    return {
      ok: false,
      error: insertError?.message || 'Failed to save image record',
      code: 'db_failed',
    }
  }

  const { error: statusError } = await supabase
    .from('dishes')
    .update({ image_status: 'ready' })
    .eq('id', dishId)
    .eq('restaurant_id', restaurantId)

  if (statusError) {
    // Image row exists and is primary — surface soft failure but keep going with cleanup.
    console.warn('Failed to update dish image_status:', statusError.message)
  }

  const removed: ExistingDishImage[] = []
  for (const old of previousPrimaries) {
    const { error: deleteError } = await supabase
      .from('dish_images')
      .delete()
      .eq('id', old.id)
      .eq('restaurant_id', restaurantId)

    if (deleteError) {
      console.warn('Failed to delete old dish_images row:', old.id, deleteError.message)
      continue
    }
    removed.push(old)
    if (old.storage_path) {
      await removeStorageObject(DISH_IMAGES_BUCKET, old.storage_path)
    }
  }

  return {
    ok: true,
    image: {
      id: inserted.id,
      storagePath: uploaded.storagePath,
      publicUrl: uploaded.publicUrl,
    },
    removed,
  }
}

/** Notify public menu listeners to refetch after media changes. */
export const MENU_DATA_CHANGED_EVENT = 'caravan:menu-data-changed'

export function notifyMenuDataChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MENU_DATA_CHANGED_EVENT))
  }
}
