import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'

export default function SettingsPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const rid = profile?.restaurant_id
  const [form, setForm] = useState({
    name: 'Caravan House',
    subtitle_en: '',
    subtitle_uz: '',
    subtitle_ru: '',
    tagline_en: '',
    tagline_uz: '',
    tagline_ru: '',
    phone_primary: '',
    phone_secondary: '',
    instagram: '',
    address_line: '',
    city: '',
    state: '',
    postal_code: '',
    maps_url: '',
    currency: 'USD',
    color_primary: '#1B5E3B',
    color_accent: '#C4A35A',
    service_fee_cents: 0,
    seo_title_en: '',
    seo_description_en: '',
    logo_url: '',
  })
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!rid) return
    void (async () => {
      const [r, s] = await Promise.all([
        supabase.from('restaurants').select('name').eq('id', rid).single(),
        supabase.from('restaurant_settings').select('*').eq('restaurant_id', rid).single(),
      ])
      if (r.data) setForm((f) => ({ ...f, name: r.data.name }))
      if (s.data) setForm((f) => ({ ...f, ...s.data, service_fee_cents: s.data.service_fee_cents || 0 }))
    })()
  }, [rid])

  const save = async () => {
    if (!rid) return
    setMsg(null)
    await supabase.from('restaurants').update({ name: form.name }).eq('id', rid)
    const { error } = await supabase
      .from('restaurant_settings')
      .update({
        subtitle_en: form.subtitle_en,
        subtitle_uz: form.subtitle_uz,
        subtitle_ru: form.subtitle_ru,
        tagline_en: form.tagline_en,
        tagline_uz: form.tagline_uz,
        tagline_ru: form.tagline_ru,
        phone_primary: form.phone_primary,
        phone_secondary: form.phone_secondary,
        instagram: form.instagram,
        address_line: form.address_line,
        city: form.city,
        state: form.state,
        postal_code: form.postal_code,
        maps_url: form.maps_url,
        currency: form.currency,
        color_primary: form.color_primary,
        color_accent: form.color_accent,
        service_fee_cents: Number(form.service_fee_cents) || 0,
        seo_title_en: form.seo_title_en,
        seo_description_en: form.seo_description_en,
        logo_url: form.logo_url,
      })
      .eq('restaurant_id', rid)
    setMsg(error ? error.message : 'Settings saved')
  }

  const uploadLogo = async (file: File) => {
    if (!rid) return
    const path = `${rid}/logo-${Date.now()}.webp`
    const { error } = await supabase.storage.from('restaurant-assets').upload(path, file, { upsert: true })
    if (error) {
      setMsg(error.message)
      return
    }
    const { data } = supabase.storage.from('restaurant-assets').getPublicUrl(path)
    setForm((f) => ({ ...f, logo_url: data.publicUrl }))
  }

  const field = (key: keyof typeof form, label: string) => (
    <label className="block text-sm">
      {label}
      <input
        className="mt-1 h-11 w-full rounded-xl border px-3"
        value={String(form[key] ?? '')}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </label>
  )

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-heading)] text-3xl">{t.admin.settings}</h1>
      <div className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm md:grid-cols-2">
        {field('name', 'Restaurant name')}
        {field('subtitle_en', 'Subtitle EN')}
        {field('subtitle_uz', 'Subtitle UZ')}
        {field('subtitle_ru', 'Subtitle RU')}
        {field('tagline_en', 'Tagline EN')}
        {field('tagline_uz', 'Tagline UZ')}
        {field('tagline_ru', 'Tagline RU')}
        {field('phone_primary', 'Primary phone')}
        {field('phone_secondary', 'Secondary phone')}
        {field('instagram', 'Instagram')}
        {field('address_line', 'Address')}
        {field('city', 'City')}
        {field('state', 'State')}
        {field('postal_code', 'Postal code')}
        {field('maps_url', 'Maps URL')}
        {field('currency', 'Currency')}
        {field('color_primary', 'Primary color')}
        {field('color_accent', 'Accent color')}
        {field('seo_title_en', 'SEO title')}
        {field('seo_description_en', 'SEO description')}
        {field('logo_url', 'Logo URL')}
        <label className="block text-sm">
          Upload logo
          <input type="file" accept="image/*" className="mt-1 block w-full text-sm" onChange={(e) => e.target.files?.[0] && void uploadLogo(e.target.files[0])} />
        </label>
      </div>
      <button type="button" onClick={() => void save()} className="rounded-xl bg-[var(--color-green)] px-5 py-2.5 text-white">
        {t.common.save}
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  )
}
