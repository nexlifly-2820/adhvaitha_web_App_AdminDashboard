import { NextResponse } from 'next/server'
import { readDoc } from '@/lib/reviewInbox'
import { DEFAULT_BS_PRODUCTS } from '@/app/dashboard/app/content/components/bestSellersDefaults'
import { DEFAULT_FP_PRODUCTS } from '@/app/dashboard/app/content/components/freshPicksDefaults'
import { DEFAULT_LOVE_PRODUCTS } from '@/app/dashboard/app/content/components/loveChartDefaults'

export const dynamic = 'force-dynamic'

const num = (v: any) => (typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.]/g, '')) || 0)

// Website → the same Best Sellers, Fresh Picks and Most Loved lists the app shows
// (Admin → Content, docs "best_sellers", "fresh_picks", "most_loved"). Prices are checked again at checkout.
function items(list: any[]) {
  return list
    .filter((p) => p && p.enabled !== false && String(p.name || '').trim())
    .slice(0, 16)
    .map((p) => ({
      name: String(p.name),
      tag: String(p.badge || p.tagline || ''),
      variants: Array.isArray(p.variants) && p.variants.length
        ? p.variants.map((v: any) => ({ label: String(v?.label || ''), price: num(v?.price), mrp: num(v?.mrp), inStock: v?.inStock !== false })).filter((v: any) => v.price > 0)
        : num(p.price) > 0 ? [{ label: '', price: num(p.price), mrp: num(p.mrp), inStock: true }] : [],
    }))
}
const saved = (d: any) => (Array.isArray(d?.products) && d.products.length ? d.products : null)

export async function GET() {
  const [bs, fp, ml] = await Promise.all(['best_sellers', 'fresh_picks', 'most_loved'].map((k) => readDoc(k).catch(() => null)))
  return NextResponse.json({
    success: true,
    bestSellers: items(saved(bs) || (DEFAULT_BS_PRODUCTS as any[])),
    freshPicks: items(saved(fp) || (DEFAULT_FP_PRODUCTS as any[])),
    mostLoved: items(saved(ml) || (DEFAULT_LOVE_PRODUCTS as any[])),
  }, { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' } })
}
