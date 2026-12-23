import { NextResponse } from 'next/server'
import { readDoc } from '@/lib/reviewInbox'
import { DEFAULT_SH_CATEGORIES } from '@/app/dashboard/app/content/components/shopCatalogDefaults'
import { readWebStore } from '@/lib/storeSettings'
import { aboutFor } from '@/lib/productAbout'
import { realLetters, lettersFor, averageStars } from '@/lib/realReviews'

export const dynamic = 'force-dynamic'

const num = (v: any) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')) || 0)

// Website → the one shared product list (Admin → Shop catalogue). Same names, descriptions, sizes, prices, stock as the app.
// Each product's "web" box decides if/how it shows on the website. The price charged is checked again at checkout.
export async function GET(request: Request) {
  try {
    const all = new URL(request.url).searchParams.get('all') === '1'
    const [d, store, fees, letters] = await Promise.all([readDoc('shop_catalog').catch(() => null), readWebStore(), readDoc('delivery_config').catch(() => null), realLetters().catch(() => [] as any[])])
    const cats: any[] = Array.isArray(d?.categories) && d.categories.length ? d.categories : (DEFAULT_SH_CATEGORIES as any[])
    const hidden = new Set(store.hidden)
    let shared = false
    const products = cats.flatMap((c) =>
      (Array.isArray(c?.products) ? c.products : [])
        .filter((p: any) => p?.name)
        .map((p: any) => {
          const web = p?.web && typeof p.web === 'object' ? p.web : null
          if (web) shared = true
          // with a website box: its "Show on website"; old products without one: shown when on in the app
          const onWeb = web ? web.show === true : p?.enabled !== false && c?.enabled !== false
          return {
            id: String(p.id || p.name),
            name: String(p.name),
            image: String(p.image || ''),
            description: String(p.description || ''),
            // only real approved customer reviews make a rating; 0 = no reviews yet (nothing is shown)
            rating: averageStars(lettersFor(letters, String(p.name))),
            spice: num(p.spice),
            // a category named "Groceries" always gets the key 'groceries' so the website and app can find it
            category: /grocer/i.test(String(c?.name || c?.label || c?.slug || '')) ? 'groceries' : String(c?.id || ''),
            categoryName: String(c?.name || c?.label || ''),
            onWeb: onWeb && !hidden.has(String(p.id || p.name)),
            hidden: hidden.has(String(p.id || p.name)),
            web: web ? { category: String(web.category || ''), image: String(web.image || ''), badge: String(web.badge || ''), sourceId: String(web.sourceId || '') } : null,
            // product details shown on the website's product page (same as the app)
            tag: String(p.tag || ''),
            ingredients: (Array.isArray(p?.ingredients) ? p.ingredients : []).map((g: any) => String(g?.name || '').trim()).filter(Boolean).slice(0, 12),
            process: String(p.process || ''),
            processText: String(p.processText || ''),
            origin: String(p.origin || ''),
            shelfLife: String(p.shelfLife || ''),
            storage: String(p.storage || ''),
            highlight: String(p.highlight || ''),
            features: (Array.isArray(p?.features) ? p.features : []).map((f: any) => String(f || '').trim()).filter(Boolean).slice(0, 6),
            about: String((typeof p.about === 'string' && p.about.trim()) ? p.about : aboutFor(String(p.name))).slice(0, 2000),
            faqs: String(p.faqs || '').split('\n').map((l: string) => l.split('|')).filter((x: string[]) => x.length >= 2 && x[0].trim() && x.slice(1).join('|').trim()).slice(0, 12).map((x: string[]) => ({ q: x[0].trim().slice(0, 200), a: x.slice(1).join('|').trim().slice(0, 800) })),
            variants: (Array.isArray(p?.variants) ? p.variants : [])
              .filter((v: any) => String(v?.label || '').trim())
              .map((v: any) => ({ label: String(v.label), price: num(v.price), mrp: num(v.mrp), inStock: v?.inStock !== false })),
          }
        })
        .filter((p: any) => p.variants.length && (all || p.onWeb)),
    )
    return NextResponse.json({
      success: true,
      shared,
      shopEnabled: store.shopEnabled,
      codEnabled: store.codEnabled,
      notice: store.notice,
      delivery: { base: fees?.base_fee == null ? 40 : num(fees.base_fee), free: fees?.free_threshold == null ? 500 : num(fees.free_threshold) },
      products,
    }, { headers: { 'Cache-Control': 's-maxage=30, stale-while-revalidate=120' } })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not load products' }, { status: 500 })
  }
}
