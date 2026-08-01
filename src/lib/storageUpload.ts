import { supabase } from '@/lib/supabase'

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

export type AllowedImageExtension = (typeof ALLOWED_IMAGE_EXTENSIONS)[number]
export type RestaurantAssetKind = 'logo' | 'cover' | 'social-preview'

export const DISH_IMAGES_BUCKET = 'dish-images'
export const RESTAURANT_ASSETS_BUCKET = 'restaurant-assets'

export function getSafeImageExtension(fileName: string): AllowedImageExtension {
  const originalExtension = fileName.split('.').pop()?.toLowerCase() || 'jpg'
  return (ALLOWED_IMAGE_EXTENSIONS as readonly string[]).includes(originalExtension)
    ? (originalExtension as AllowedImageExtension)
    : 'jpg'
}

export function isAllowedImageFile(file: File): boolean {
  return (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)
}

/** Safe dish image key: never includes the original filename. */
export function buildDishImageStoragePath(
  restaurantId: string,
  dishId: string,
  fileName: string,
): string {
  return `${restaurantId}/${dishId}/${crypto.randomUUID()}.${getSafeImageExtension(fileName)}`
}

/** Safe restaurant asset key (logo / cover / social preview). */
export function buildRestaurantAssetStoragePath(
  restaurantId: string,
  kind: RestaurantAssetKind,
  fileName: string,
): string {
  return `${restaurantId}/${kind}/${crypto.randomUUID()}.${getSafeImageExtension(fileName)}`
}

type UploadOk = { ok: true; storagePath: string; publicUrl: string }
type UploadErr = { ok: false; error: string; code?: 'unsupported_type' | 'upload_failed' }

export async function uploadDishImage(params: {
  restaurantId: string
  dishId: string
  file: File
}): Promise<UploadOk | UploadErr> {
  if (!isAllowedImageFile(params.file)) {
    return { ok: false, error: 'unsupported_type', code: 'unsupported_type' }
  }

  const storagePath = buildDishImageStoragePath(
    params.restaurantId,
    params.dishId,
    params.file.name,
  )

  const { error } = await supabase.storage.from(DISH_IMAGES_BUCKET).upload(storagePath, params.file, {
    cacheControl: '3600',
    upsert: false,
    contentType: params.file.type,
  })

  if (error) {
    return { ok: false, error: error.message, code: 'upload_failed' }
  }

  const { data } = supabase.storage.from(DISH_IMAGES_BUCKET).getPublicUrl(storagePath)
  return { ok: true, storagePath, publicUrl: data.publicUrl }
}

export async function uploadRestaurantAsset(params: {
  restaurantId: string
  kind: RestaurantAssetKind
  file: File
}): Promise<UploadOk | UploadErr> {
  if (!isAllowedImageFile(params.file)) {
    return { ok: false, error: 'unsupported_type', code: 'unsupported_type' }
  }

  const storagePath = buildRestaurantAssetStoragePath(
    params.restaurantId,
    params.kind,
    params.file.name,
  )

  const { error } = await supabase.storage
    .from(RESTAURANT_ASSETS_BUCKET)
    .upload(storagePath, params.file, {
      cacheControl: '3600',
      upsert: false,
      contentType: params.file.type,
    })

  if (error) {
    return { ok: false, error: error.message, code: 'upload_failed' }
  }

  const { data } = supabase.storage.from(RESTAURANT_ASSETS_BUCKET).getPublicUrl(storagePath)
  return { ok: true, storagePath, publicUrl: data.publicUrl }
}

export async function removeStorageObject(bucket: string, storagePath: string) {
  if (!storagePath || storagePath.startsWith('local:')) return
  await supabase.storage.from(bucket).remove([storagePath])
}
