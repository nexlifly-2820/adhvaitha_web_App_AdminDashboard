import { NextResponse } from 'next/server'
import { readDoc } from '@/lib/reviewInbox'
import { fetchApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

const num = (v: any) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')) || 0)
const norm = (s: any) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

// App cart → "Goes well with your order", from Admin → Shop catalogue.
// Products tagged best seller / popular / loved come first, then one product from each category.
// Only products that are switched on, in stock and priced; groceries are left out.
export async function GET() {
  try {
    const [d, appProducts] = await Promise.all([
      readDoc('shop_catalog').catch(() => null),
      fetchApi('/app_products.php').catch(() => null),
    ])
    // the cart adds products by their name in the app's product list, so use those exact names when we have them
    const list: any[] = Array.isArray(appProducts?.products) ? appProducts.products : Array.isArray(appProducts) ? appProducts : []
    const appNames = new Map<string, string>(list.filter((p: any) => p?.name).map((p: any) => [norm(p.name), String(p.name)] as [string, string]))
    const cats: any[] = (Array.isArray(d?.categories) ? d.categories : []).filter(
      (c: any) => c?.enabled !== false && !/grocer/i.test(String(c?.name || c?.label || c?.id || '')),
    )
    const pick = (p: any) => {
      if (!p?.name || p?.enabled === false) return null
      const v = (Array.isArray(p?.variants) ? p.variants : []).find((x: any) => String(x?.label || '').trim() && x?.inStock !== false && num(x?.price) > 0)
      if (!v) return null
      const name = appNames.size ? appNames.get(norm(p.name)) : String(p.name)
      if (!name) return null
      return { productId: name.toLowerCase().replace(/ /g, '-'), variantId: '', name, imageUrl: String(p.image || ''), price: num(v.price) }
    }
    const tagged = cats.flatMap((c: any) => (Array.isArray(c?.products) ? c.products : []).filter((p: any) => /best|popular|loved|favou?rite/i.test(String(p?.tag || ''))))
    const firsts = cats.map((c: any) => (Array.isArray(c?.products) ? c.products : []).find((p: any) => p?.enabled !== false)).filter(Boolean)
    const seen = new Set<string>()
    const suggestions = [...tagged, ...firsts]
      .map(pick)
      .filter((s: any) => s && !seen.has(s.name) && (seen.add(s.name), true))
      .slice(0, 6)
    return NextResponse.json({ success: true, suggestions }, { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' } })
  } catch {
    return NextResponse.json({ success: false, suggestions: [] })
  }
}
