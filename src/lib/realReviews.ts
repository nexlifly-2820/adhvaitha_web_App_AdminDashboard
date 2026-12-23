import { readDoc } from '@/lib/reviewInbox'

// Reviews and ratings shown to customers come only from letters real customers sent from the app
// and the admin approved (Admin → App → Reviews). Those letters carry fromApp: true.
// Letters typed in by hand in the content editor are not reviews and never count.

export const normName = (s: any) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

export const starsOf = (r: any) => Math.min(5, Math.max(1, Math.round(Number(r?.stars) || 5)))

/** Approved letters from real customers (newest first, as saved by the Reviews page). */
export async function realLetters(): Promise<any[]> {
  const d = await readDoc('reviews').catch(() => null)
  return (Array.isArray(d?.reviews) ? d.reviews : []).filter(
    (r: any) => r && r.fromApp === true && r.enabled !== false && String(r.text || '').trim(),
  )
}

/** The letters about one product (matched by name, same rule as the website's product page). */
export function lettersFor(all: any[], product: string) {
  const p = normName(product)
  if (p.length < 4) return []
  return all.filter((r) => {
    const n = normName(r.productName || r.productId)
    return n && n.length >= 4 && (n === p || n.includes(p) || p.includes(n))
  })
}

/** Average stars (one decimal), or 0 when there are no real reviews yet. */
export function averageStars(list: any[]) {
  return list.length ? Math.round((list.reduce((s, r) => s + starsOf(r), 0) / list.length) * 10) / 10 : 0
}
