import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/lib/i18n'
import {
  Button,
  FormField,
  Input,
  PageHeader,
  Select,
  Tabs,
  useToast,
} from '@/components/ui'

const SECTIONS = [
  { id: 'general', label: 'General' },
  { id: 'branding', label: 'Branding' },
  { id: 'contact', label: 'Contact' },
  { id: 'languages', label: 'Languages' },
  { id: 'seo', label: 'SEO' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']

export default function SettingsPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const toast = useToast()
  const rid = profile?.restaurant_id
  const [section, setSection] = useState<SectionId>('general')
  const [saving, setSaving] = useState(false)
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
    setSaving(true)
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
    setSaving(false)
    if (error) toast.error(error.message)
    else toast.success('Settings saved')
  }

  const uploadLogo = async (file: File) => {
    if (!rid) return
    const path = `${rid}/logo-${Date.now()}.webp`
    const { error } = await supabase.storage.from('restaurant-assets').upload(path, file, { upsert: true })
    if (error) {
      toast.error(error.message)
      return
    }
    const { data } = supabase.storage.from('restaurant-assets').getPublicUrl(path)
    setForm((f) => ({ ...f, logo_url: data.publicUrl }))
    toast.success('Logo uploaded — save to apply')
  }

  const field = (key: keyof typeof form, label: string, helper?: string) => (
    <FormField label={label} helper={helper}>
      <Input
        value={String(form[key] ?? '')}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </FormField>
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.admin.settings}
        subtitle="Restaurant identity, contact details, branding, and SEO."
        actions={
          <Button loading={saving} onClick={() => void save()}>
            {t.common.save}
          </Button>
        }
      />

      <div className="md:hidden">
        <FormField label="Settings section">
          <Select value={section} onChange={(e) => setSection(e.target.value as SectionId)}>
            {SECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="hidden md:block">
        <Tabs
          value={section}
          onChange={(id) => setSection(id as SectionId)}
          tabs={SECTIONS.map((s) => ({ id: s.id, label: s.label }))}
        />
      </div>

      <div className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5">
        {section === 'general' && (
          <div className="grid gap-3 md:grid-cols-2">
            {field('name', 'Restaurant name')}
            {field('currency', 'Currency')}
            <FormField label="Service fee (cents)">
              <Input
                type="number"
                value={String(form.service_fee_cents ?? 0)}
                onChange={(e) => setForm({ ...form, service_fee_cents: Number(e.target.value) || 0 })}
              />
            </FormField>
          </div>
        )}

        {section === 'branding' && (
          <div className="grid gap-3 md:grid-cols-2">
            {field('color_primary', 'Primary color')}
            {field('color_accent', 'Accent color')}
            {field('logo_url', 'Logo URL')}
            <FormField label="Upload logo">
              <Input
                type="file"
                accept="image/*"
                className="pt-2"
                onChange={(e) => e.target.files?.[0] && void uploadLogo(e.target.files[0])}
              />
            </FormField>
            {form.logo_url && (
              <div className="md:col-span-2">
                <img src={form.logo_url} alt="Logo preview" className="h-20 w-20 rounded-2xl object-cover ring-1 ring-border" />
              </div>
            )}
          </div>
        )}

        {section === 'contact' && (
          <div className="grid gap-3 md:grid-cols-2">
            {field('phone_primary', 'Primary phone')}
            {field('phone_secondary', 'Secondary phone')}
            {field('instagram', 'Instagram')}
            {field('address_line', 'Address')}
            {field('city', 'City')}
            {field('state', 'State')}
            {field('postal_code', 'Postal code')}
            {field('maps_url', 'Maps URL')}
          </div>
        )}

        {section === 'languages' && (
          <div className="grid gap-3 md:grid-cols-2">
            {field('subtitle_en', 'Subtitle EN')}
            {field('subtitle_uz', 'Subtitle UZ')}
            {field('subtitle_ru', 'Subtitle RU')}
            {field('tagline_en', 'Tagline EN')}
            {field('tagline_uz', 'Tagline UZ')}
            {field('tagline_ru', 'Tagline RU')}
          </div>
        )}

        {section === 'seo' && (
          <div className="grid gap-3 md:grid-cols-2">
            {field('seo_title_en', 'SEO title')}
            {field('seo_description_en', 'SEO description')}
          </div>
        )}

        <div className="sticky bottom-0 mt-6 flex justify-end border-t border-border bg-white/95 pt-4 safe-pb md:static">
          <Button loading={saving} onClick={() => void save()}>
            {t.common.save}
          </Button>
        </div>
      </div>
    </div>
  )
}
