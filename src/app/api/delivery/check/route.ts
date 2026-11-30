import { NextResponse } from 'next/server'
import { readShopSettings, pinMatches } from '@/lib/shopSettings'
import { shiprocketServiceability } from '@/lib/shiprocket'

export const dynamic = 'force-dynamic'

const cache = new Map<string, { at: number; v: any }>()

// App / website → GET /api/delivery/check?pincode=500001
// { deliverable, cod, minDays, maxDays, fromDate, toDate, place, note }
export async function GET(request: Request) {
  const pin = String(new URL(request.url).searchParams.get('pincode') || '').replace(/\D/g, '')
  if (!/^[1-9]\d{5}$/.test(pin)) return NextResponse.json({ success: false, error: 'Enter a valid 6-digit pincode' }, { status: 400 })

  const hit = cache.get(pin)
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return NextResponse.json(hit.v)

  const s = await readShopSettings()
  let place = ''
  let exists = true
  try {
    const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { cache: 'no-store', signal: AbortSignal.timeout(6000) })
    const j = await r.json()
    const po = Array.isArray(j) ? j[0] : null
    if (po?.Status === 'Error' || (po && Array.isArray(po.PostOffice) && !po.PostOffice.length)) exists = false
    const first = po?.PostOffice?.[0]
    if (first) place = [first.District, first.State].filter(Boolean).join(', ')
  } catch { /* the post office lookup is only for the place name */ }

  let deliverable = exists && !pinMatches(s.blockedPincodes, pin)
  let cod = deliverable && !pinMatches(s.codBlockedPincodes, pin)
  let minDays = s.minDays
  let maxDays = s.maxDays
  if (deliverable) {
    try {
      const c = await shiprocketServiceability(pin, true)
      if (c) {
        deliverable = c.deliverable
        cod = cod && c.cod
        if (c.days > 0) { minDays = Math.max(1, c.days + 1); maxDays = Math.max(minDays, c.days + 2) } // +1 day to cook & pack
      }
    } catch { /* courier check failed → use the admin's days */ }
  }

  const add = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10)
  const v = {
    success: true,
    pincode: pin,
    deliverable,
    cod: deliverable && cod,
    minDays,
    maxDays,
    fromDate: add(minDays),
    toDate: add(maxDays),
    place,
    note: deliverable ? s.deliveryNote : (exists ? 'Sorry, we don\'t deliver to this pincode yet' : 'This pincode doesn\'t look right'),
  }
  cache.set(pin, { at: Date.now(), v })
  if (cache.size > 2000) cache.clear()
  return NextResponse.json(v)
}
