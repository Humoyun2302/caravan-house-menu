import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'

type Img = {
  id: string
  public_url: string
  alt_text: string | null
  dish_id: string
  dishes?: { slug: string; dish_translations?: { language: string; name: string }[] } | null
}

export default function MediaPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const rid = profile?.restaurant_id
  const [images, setImages] = useState<Img[]>([])
  const [dishId, setDishId] = useState('')
  const [dishes, setDishes] = useState<{ id: string; name: string }[]>([])
  const [msg, setMsg] = useState<string | null>(null)

  const load = async () => {
    if (!rid) return
    const [imgRes, dishRes] = await Promise.all([
      supabase
        .from('dish_images')
        .select('id, public_url, alt_text, dish_id, dishes(slug, dish_translations(language, name))')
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
  }

  useEffect(() => {
    void load()
  }, [rid])

  const upload = async (file: File) => {
    if (!rid || !dishId) {
      setMsg('Select a dish first')
      return
    }
    const path = `${rid}/${dishId}/${Date.now()}-${file.name}`
    const { error } = await supabase.storage.from('dish-images').upload(path, file)
    if (error) {
      setMsg(error.message)
      return
    }
    const { data } = supabase.storage.from('dish-images').getPublicUrl(path)
    await supabase.from('dish_images').insert({
      restaurant_id: rid,
      dish_id: dishId,
      storage_path: path,
      public_url: data.publicUrl,
      alt_text: file.name,
      is_primary: true,
      sort_order: 0,
    })
    await supabase.from('dishes').update({ image_status: 'ready' }).eq('id', dishId)
    setMsg('Uploaded')
    await load()
  }

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.media}</h1>
      <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-4 shadow-sm">
        <select className="h-11 rounded-xl border px-3" value={dishId} onChange={(e) => setDishId(e.target.value)}>
          <option value="">Select dish</option>
          {dishes.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
      </div>
      {msg && <p className="text-sm">{msg}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {images.map((img) => {
          const dishName =
            img.dishes?.dish_translations?.find((x) => x.language === 'en')?.name || img.dishes?.slug || img.dish_id
          return (
            <div key={img.id} className="rounded-2xl bg-white p-2 shadow-sm">
              <img src={img.public_url} alt={img.alt_text || ''} className="aspect-square w-full rounded-xl object-cover" />
              <p className="mt-2 truncate text-xs">{dishName}</p>
              <button
                type="button"
                className="mt-1 text-xs text-[var(--color-burgundy)] underline"
                onClick={async () => {
                  if (!confirm('Delete image?')) return
                  await supabase.from('dish_images').delete().eq('id', img.id).eq('restaurant_id', rid!)
                  await load()
                }}
              >
                Delete
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
