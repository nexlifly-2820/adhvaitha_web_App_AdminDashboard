import { NextResponse } from 'next/server'
import { readDoc } from '@/lib/reviewInbox'
import { DEFAULT_COMBO_PRODUCTS, DEFAULT_COMBO_SETTINGS } from '@/app/dashboard/app/content/components/comboDefaults'
import { DEFAULT_SETTINGS as DEFAULT_PAIR_SETTINGS, DEFAULT_COUPLES } from '@/app/dashboard/app/content/components/pairDefaults'

export const dynamic = 'force-dynamic'

const num = (v: any) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')) || 0)
// app pictures ("assets/images/…") only exist inside the app — the website matches those by product name instead
const webImg = (s: any) => (/^https?:\/\//.test(String(s || '')) ? String(s) : '')

// Website → Amma's Combo Box + Art of Pairing, from the same admin data the app uses
// (docs "combo_box" and "art_of_pairing"). Prices are checked again at checkout (lib/pricing).
export async function GET() {
  try {
    const [c, p] = await Promise.all([readDoc('combo_box').catch(() => null), readDoc('art_of_pairing').catch(() => null)])
    const v2 = String(c?.version) === '2' && Array.isArray(c?.products) && c.products.length
    const cs: any = v2 && c.settings ? c.settings : DEFAULT_COMBO_SETTINGS
    const cp: any[] = v2 ? c.products : (DEFAULT_COMBO_PRODUCTS as any[])
    const sizes: string[] = (Array.isArray(cs?.sizes) && cs.sizes.length ? cs.sizes : ['250g', '500g', '1kg']).map(String)
    const combo = {
      enabled: cs?.enabled !== false,
      eyebrow: String(cs?.eyebrow || 'BUILD YOUR BOX'),
      title: `${cs?.titleStart || "Amma's"} ${cs?.titleAccent || 'Combo Box'}`.trim(),
      titleStart: String(cs?.titleStart || "Amma's"),
      titleAccent: String(cs?.titleAccent || 'Combo Box'),
      tagText: String(cs?.tagText || ''),
      jars: Math.max(2, Math.min(4, Math.round(num(cs?.jars)) || 4)),
      sizes,
      tiers: (Array.isArray(cs?.tiers) ? cs.tiers : [])
        .map((t: any) => ({ jars: Math.round(num(t?.jars)), percent: num(t?.percent) }))
        .filter((t: any) => t.jars > 0 && t.percent > 0)
        .sort((a: any, b: any) => a.jars - b.jars),
      products: cp
        .filter((x) => x?.enabled !== false && String(x?.name || '').trim())
        .map((x) => ({
          id: String(x.productId || x.id),
          name: String(x.name),
          category: String(x.category || ''),
          image: webImg(x.image),
          prices: Object.fromEntries(
            sizes.map((s) => {
              const pr = x?.prices?.[s]
              return [s, { price: num(pr?.price), mrp: num(pr?.mrp), inStock: pr?.inStock !== false && num(pr?.price) > 0 }]
            }),
          ),
        })),
    }
    const plist: any[] = Array.isArray(p?.couples) && p.couples.length ? p.couples : (DEFAULT_COUPLES as any[])
    const side = (s: any) => ({ name: String(s?.name || ''), bio: String(s?.bio || ''), image: webImg(s?.image), tags: Array.isArray(s?.tags) ? s.tags.map(String).slice(0, 4) : [] })
    const pairing = {
      settings: { ...DEFAULT_PAIR_SETTINGS, ...(p?.settings || {}) },
      couples: plist
        .filter((x) => x?.enabled !== false && x?.a?.name && x?.b?.name)
        .map((x) => ({
          id: String(x.id),
          name: String(x.name || `${x.a.name} + ${x.b.name}`),
          tag: String(x.tag || ''),
          mealIcon: String(x.mealIcon || ''),
          mealName: String(x.mealName || ''),
          lovedText: String(x.lovedText || ''),
          tip: String(x.tip || ''),
          a: side(x.a),
          b: side(x.b),
          weights: (Array.isArray(x.weights) ? x.weights : [])
            .map((w: any) => ({ label: String(w?.label || ''), price: num(w?.price), mrp: num(w?.mrp) }))
            .filter((w: any) => w.label && w.price > 0),
        }))
        .filter((x) => x.weights.length),
    }
    return NextResponse.json({ success: true, combo, pairing }, { headers: { 'Cache-Control': 's-maxage=30, stale-while-revalidate=120' } })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not load bundles' }, { status: 500 })
  }
}
