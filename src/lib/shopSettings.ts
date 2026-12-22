// App shop settings (doc "app_shop_settings"): delivery days, pincodes we can't reach, gift option,
// order e-mails and the popular searches shown in the app. Edited in Admin → App → Shop Settings.
import { readDoc, writeDoc } from '@/lib/reviewInbox'

export interface ShopSettings {
  minDays: number
  maxDays: number
  blockedPincodes: string[]
  codBlockedPincodes: string[]
  deliveryNote: string
  giftEnabled: boolean
  orderEmails: boolean
  popularSearches: string[]
  fssai: string
  /** WhatsApp order messages on/off (templates must be approved in WhatsApp Manager) */
  waOrderMessages: { placed: boolean; shipped: boolean; out_for_delivery: boolean; delivered: boolean; rejected: boolean; alert: boolean }
  /** numbers that get the "New order" alert, e.g. 919876543210 */
  waAlertNumbers: string[]
}

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  minDays: 3,
  maxDays: 5,
  blockedPincodes: [],
  codBlockedPincodes: [],
  deliveryNote: '',
  giftEnabled: true,
  orderEmails: true,
  fssai: '',
  waOrderMessages: { placed: true, shipped: true, out_for_delivery: true, delivered: true, rejected: true, alert: true },
  waAlertNumbers: [],
  popularSearches: ['Mango pickle', 'Gongura', 'Avakaya', 'Podi', 'Sweets', 'Chicken pickle'],
}

const pins = (v: any) =>
  (Array.isArray(v) ? v : String(v ?? '').split(/[\s,]+/))
    .map((x: any) => String(x).replace(/\D/g, ''))
    .filter((x: string) => x.length >= 3 && x.length <= 6)
    .slice(0, 2000)

// "New order" alert numbers: digits only, 10-digit Indian numbers get 91 in front, up to 10 numbers
const alertNumbers = (v: any) =>
  Array.from(new Set((Array.isArray(v) ? v : String(v ?? '').split(/[\n,]+/))
    .map((x: any) => { let n = String(x).replace(/\D/g, ''); if (n.length === 11 && n.startsWith('0')) n = n.slice(1); if (n.length === 10) n = '91' + n; return n })
    .filter((n: string) => n.length >= 11 && n.length <= 15)))
    .slice(0, 10)

const words = (v: any) =>
  (Array.isArray(v) ? v : String(v ?? '').split(/\n|,/))
    .map((x: any) => String(x).replace(/[<>]/g, '').trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 12)

export function cleanShopSettings(d: any, base: ShopSettings = DEFAULT_SHOP_SETTINGS): ShopSettings {
  const n = (v: any, def: number, lo: number, hi: number) => {
    const x = Math.round(Number(v))
    return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : def
  }
  const minDays = n(d?.minDays, base.minDays, 1, 30)
  const maxDays = Math.max(minDays, n(d?.maxDays, base.maxDays, 1, 45))
  return {
    minDays,
    maxDays,
    blockedPincodes: d?.blockedPincodes === undefined ? base.blockedPincodes : pins(d.blockedPincodes),
    codBlockedPincodes: d?.codBlockedPincodes === undefined ? base.codBlockedPincodes : pins(d.codBlockedPincodes),
    deliveryNote: d?.deliveryNote === undefined ? base.deliveryNote : String(d.deliveryNote).replace(/[<>]/g, '').slice(0, 160),
    giftEnabled: d?.giftEnabled === undefined ? base.giftEnabled : d.giftEnabled !== false,
    orderEmails: d?.orderEmails === undefined ? base.orderEmails : d.orderEmails !== false,
    popularSearches: d?.popularSearches === undefined ? base.popularSearches : words(d.popularSearches),
    fssai: d?.fssai === undefined ? base.fssai : String(d.fssai).replace(/[^0-9A-Za-z ]/g, '').trim().slice(0, 20),
    waOrderMessages: (() => {
      const b = base.waOrderMessages || DEFAULT_SHOP_SETTINGS.waOrderMessages, v = d?.waOrderMessages || {}
      const pick = (k: keyof ShopSettings['waOrderMessages']) => (v[k] === undefined ? b[k] !== false : v[k] !== false)
      return { placed: pick('placed'), shipped: pick('shipped'), out_for_delivery: pick('out_for_delivery'), delivered: pick('delivered'), rejected: pick('rejected'), alert: pick('alert') }
    })(),
    waAlertNumbers: d?.waAlertNumbers === undefined ? (base.waAlertNumbers || []) : alertNumbers(d.waAlertNumbers),
  }
}

export async function readShopSettings(): Promise<ShopSettings> {
  const d = await readDoc('app_shop_settings').catch(() => null)
  return cleanShopSettings(d || {})
}

export async function writeShopSettings(patch: any): Promise<ShopSettings> {
  const next = cleanShopSettings(patch, await readShopSettings())
  await writeDoc('app_shop_settings', { version: 1, ...next, updatedAt: new Date().toISOString() })
  return next
}

/** true when a pincode is in the list (a 3-digit entry blocks every pincode that starts with it) */
export const pinMatches = (list: string[], pin: string) => list.some((p) => (p.length === 6 ? p === pin : pin.startsWith(p)))
