// One place that answers "can we deliver to this pincode, is COD allowed, and when will it arrive?"
// Used by the pincode check (website + app) and again at checkout so orders can't slip through.
import { readShopSettings, pinMatches } from '@/lib/shopSettings'
import { shiprocketServiceability } from '@/lib/shiprocket'

export interface DeliveryAnswer {
  success: true
  pincode: string
  deliverable: boolean
  cod: boolean
  minDays: number
  maxDays: number
  fromDate: string
  toDate: string
  place: string
  note: string
  source: 'shiprocket' | 'settings'
}

const cache = new Map<string, { at: number; v: DeliveryAnswer }>()

export async function checkDelivery(pin: string): Promise<DeliveryAnswer> {
  const hit = cache.get(pin)
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.v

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
  } catch { /* only for the place name */ }

  let deliverable = exists && !pinMatches(s.blockedPincodes, pin)
  let cod = deliverable && !pinMatches(s.codBlockedPincodes, pin)
  let minDays = s.minDays
  let maxDays = s.maxDays
  let source: DeliveryAnswer['source'] = 'settings'
  if (deliverable) {
    try {
      const c = await shiprocketServiceability(pin, true)
      if (c) {
        source = 'shiprocket'
        deliverable = c.deliverable
        cod = cod && c.cod
        if (c.days > 0) { minDays = Math.max(1, c.days + 1); maxDays = Math.max(minDays, c.days + 2) } // +1 day to cook & pack
      }
    } catch { /* Shiprocket didn't answer → admin's own rules */ }
  }

  const add = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10)
  const v: DeliveryAnswer = {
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
    source,
  }
  cache.set(pin, { at: Date.now(), v })
  if (cache.size > 2000) cache.clear()
  return v
}

/** For checkout: returns an error message when the order can't go to this pincode (or COD isn't allowed there). */
export async function deliveryProblem(pinRaw: string, wantsCod: boolean): Promise<string> {
  const pin = String(pinRaw || '').replace(/\D/g, '')
  if (!/^[1-9]\d{5}$/.test(pin)) return '' // no pincode sent → nothing to check here (address form already asks for one)
  const d = await checkDelivery(pin)
  if (!d.deliverable) return `Sorry, we don't deliver to ${pin} yet`
  if (wantsCod && !d.cod) return `Cash on Delivery is not available for ${pin}. Please pay online.`
  return ''
}
