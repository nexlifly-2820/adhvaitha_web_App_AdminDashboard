import { NextResponse } from 'next/server'
import { readDoc } from '@/lib/reviewInbox'
import { DEFAULT_SPECIALS, DEFAULT_SPECIALS_SETTINGS } from '@/app/dashboard/app/content/components/specialsDefaults'

export const dynamic = 'force-dynamic'

const num = (v: any) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')) || 0)

// Website → the same "Ambhujakshi Specials" the app shows (Admin → Content → Ambhujakshi Specials, doc "specials_light").
export async function GET() {
  const d = await readDoc('specials_light').catch(() => null)
  const saved: any[] = (Array.isArray(d?.list) ? d.list : []).filter((e: any) => e && e.enabled !== false && e.name && Array.isArray(e.variants) && e.variants.length)
  const list: any[] = saved.length ? saved : (DEFAULT_SPECIALS as any[]).filter((e) => e.enabled !== false)
  const settings = { ...DEFAULT_SPECIALS_SETTINGS, ...(saved.length && d?.settings ? d.settings : {}) }
  return NextResponse.json({
    success: true,
    settings: { enabled: settings.enabled !== false, title: String(settings.title || 'AMBHUJAKSHI'), subtitle: String(settings.subtitle || 'SPECIALS'), tagline: String(settings.tagline || ''), tagText: String(settings.tagText || "AMMA'S SPECIAL") },
    items: list.slice(0, 12).map((e) => ({
      id: String(e.id || e.name),
      name: String(e.name),
      story: String(e.story || ''),
      image: /^https?:\/\//.test(String(e.image || '')) ? String(e.image) : '', // app pictures are matched by name on the website
      features: (Array.isArray(e.features) ? e.features : []).map((f: any) => String(f?.text || '')).filter(Boolean).slice(0, 3),
      variants: (Array.isArray(e.variants) ? e.variants : []).map((v: any) => ({ label: String(v?.label || ''), price: num(v?.price), mrp: num(v?.mrp) })).filter((v: any) => v.label && v.price > 0),
    })),
  }, { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' } })
}
