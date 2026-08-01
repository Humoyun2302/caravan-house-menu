import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2, Upload, ZoomIn } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import {
  DISH_IMAGES_BUCKET,
  removeStorageObject,
  uploadDishImage,
} from '@/lib/storageUpload'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  FormField,
  LoadingSkeleton,
  Modal,
  PageHeader,
  SectionCard,
  Select,
  useToast,
} from '@/components/ui'

type Img = {
  id: string
  public_url: string
  storage_path: string | null
  alt_text: string | null
  dish_id: string
  dishes?: { slug: string; dish_translations?: { language: string; name: string }[] } | null
}

export default function MediaPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const toast = useToast()
  const rid = profile?.restaurant_id
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [images, setImages] = useState<Img[]>([])
  const [dishId, setDishId] = useState('')
  const [dishes, setDishes] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<Img | null>(null)
  const [toDelete, setToDelete] = useState<Img | null>(null)

  const load = async () => {
    if (!rid) return
    setLoading(true)
    const [imgRes, dishRes] = await Promise.all([
      supabase
        .from('dish_images')
        .select('id, public_url, storage_path, alt_text, dish_id, dishes(slug, dish_translations(language, name))')
        .eq('restaurant_id', rid)
        .order('created_at', { ascending: false }),
      supabase.from('dishes').select('id, dish_translations(language, name)').eq('restaurant_id', rid).is('archived_at', null),
    ])
    setImages((imgRes.data || []) as unknown as Img[])
    setDishes(
      (dishRes.data || []).map((d) => {
        const tr = d.dish_translations as { language: string; name: string }[]
        return { id: d.id, name: tr?.find((x) => x.language === 'en')?.name || d.id }
      }),
    )
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [rid])

  const upload = async (file: File) => {
    if (!rid || !dishId) {
      toast.error(t.admin.selectDishFirst)
      return
    }

    setUploading(true)
    try {
      const uploaded = await uploadDishImage({
        restaurantId: rid,
        dishId,
        file,
      })

      if (!uploaded.ok) {
        toast.error(
          uploaded.code === 'unsupported_type'
            ? t.admin.unsupportedImageType
            : uploaded.error || t.common.error,
        )
        return
      }

      const { error: insertError } = await supabase.from('dish_images').insert({
        restaurant_id: rid,
        dish_id: dishId,
        storage_path: uploaded.storagePath,
        public_url: uploaded.publicUrl,
        // Keep original filename as optional metadata only — never in the storage key
        alt_text: file.name,
        is_primary: true,
        sort_order: 0,
      })

      if (insertError) {
        await removeStorageObject(DISH_IMAGES_BUCKET, uploaded.storagePath)
        toast.error(insertError.message)
        return
      }

      await supabase.from('dishes').update({ image_status: 'ready' }).eq('id', dishId)
      toast.success(t.admin.imageUploaded)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await load()
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.media}
        subtitle="Upload and manage dish photos for the public menu."
      />

      <SectionCard title="Upload image">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <FormField label="Assign to dish" required>
            <Select value={dishId} onChange={(e) => setDishId(e.target.value)} disabled={uploading}>
              <option value="">Select dish</option>
              {dishes.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </FormField>
          <label
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-green px-4 text-sm font-medium text-ivory shadow-xs hover:bg-green-dark ${
              uploading ? 'pointer-events-none opacity-70' : 'cursor-pointer'
            }`}
          >
            <Upload className="h-4 w-4" />
            {uploading ? t.admin.uploading : t.admin.chooseFile}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const next = e.target.files?.[0]
                if (next) void upload(next)
              }}
            />
          </label>
        </div>
        {uploading && (
          <p className="mt-3 text-sm text-brown-muted" role="status" aria-live="polite">
            {t.admin.uploading}
          </p>
        )}
      </SectionCard>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : images.length === 0 ? (
        <EmptyState
          title="No images yet"
          description="Select a dish and upload a photo to get started."
          icon={<ImagePlus className="h-5 w-5" />}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img) => {
            const dishName =
              img.dishes?.dish_translations?.find((x) => x.language === 'en')?.name ||
              img.dishes?.slug ||
              img.dish_id
            return (
              <article key={img.id} className="group overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                <button
                  type="button"
                  className="relative block aspect-square w-full overflow-hidden bg-cream"
                  onClick={() => setPreview(img)}
                >
                  <img src={img.public_url} alt={img.alt_text || dishName} className="h-full w-full object-cover" loading="lazy" />
                  <span className="absolute inset-0 flex items-center justify-center bg-brown/0 opacity-0 transition group-hover:bg-brown/25 group-hover:opacity-100">
                    <ZoomIn className="h-6 w-6 text-white" />
                  </span>
                </button>
                <div className="space-y-2 p-3">
                  <p className="truncate text-sm font-medium text-brown">{dishName}</p>
                  <p className="truncate text-xs text-brown-muted">{img.alt_text || 'No filename'}</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full text-burgundy hover:bg-burgundy-muted"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setToDelete(img)}
                  >
                    Delete
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title="Image preview" size="lg">
        {preview && (
          <div className="space-y-3">
            <img
              src={preview.public_url}
              alt={preview.alt_text || ''}
              className="mx-auto max-h-[60vh] w-auto max-w-full rounded-xl object-contain"
            />
            <p className="text-sm text-brown-muted">{preview.alt_text}</p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete image?"
        description="This removes the image record and the file from storage."
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          if (!toDelete || !rid) return
          if (toDelete.storage_path) {
            await removeStorageObject(DISH_IMAGES_BUCKET, toDelete.storage_path)
          }
          await supabase.from('dish_images').delete().eq('id', toDelete.id).eq('restaurant_id', rid)
          toast.success(t.admin.imageDeleted)
          setToDelete(null)
          await load()
        }}
      />
    </div>
  )
}
