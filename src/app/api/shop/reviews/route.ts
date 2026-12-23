import { NextResponse } from 'next/server'
import { readDoc } from '@/lib/reviewInbox'

export const dynamic = 'force-dynamic'

const norm = (s: any) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

// Website → approved reviews for one product (?product=<name>), newest first, with its average.
// Only letters customers sent from the app and the admin approved in App → Reviews (fromApp); Amma's own letter is not a review.
export async function GET(request: Request) {
  const p = norm(new URL(request.url).searchParams.get('product'))
  const d = await readDoc('reviews').catch(() => null)
  const all: any[] = (Array.isArray(d?.reviews) ? d.reviews : []).filter(
    // only letters real customers sent from the app (approved in Reviews); letters typed in the editor don't count
    (r: any) => r && r.fromApp === true && r.enabled !== false && r.fromAmma !== true && String(r.text || '').trim(),
  )
  const mine = p
    ? all.filter((r) => { const n = norm(r.productName || r.productId); return n && n.length >= 4 && (n === p || n.includes(p) || p.includes(n)) })
    : all
  const items = mine.slice(0, 30).map((r) => ({
    id: String(r.id || ''),
    name: String(r.name || 'Customer').slice(0, 40),
    meta: String(r.meta || '').slice(0, 60),
    text: String(r.text || '').slice(0, 600),
    stars: Math.min(5, Math.max(1, Math.round(Number(r.stars) || 5))),
    verified: r.verified === true,
    product: String(r.productName || ''),
    photo: /^https?:\/\//.test(String(r.photoUrl || '')) ? String(r.photoUrl) : '',
  }))
  const count = mine.length
  const average = count ? Math.round((mine.reduce((s, r) => s + (Math.min(5, Math.max(1, Number(r.stars) || 5))), 0) / count) * 10) / 10 : 0
  const dist = [5, 4, 3, 2, 1].map((n) => mine.filter((r) => Math.round(Number(r.stars) || 5) === n).length)
  return NextResponse.json({ success: true, count, average, dist, items }, { headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' } })
}
