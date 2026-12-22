// WhatsApp order messages (Meta-approved Utility templates, created in WhatsApp Manager):
//   order_placed           Hi {{1}} … order {{2}} of ₹{{3}} is confirmed
//   order_shipped          Hi {{1}} … order {{2}} … shipped with {{3}}      + button "Track order" (shiprocket.co/tracking/{{1}})
//   order_out_for_delivery Hi {{1}} … order {{2}} is out for delivery       + button "Track order"
//   order_delivered        Hi {{1}} … order {{2}} has been delivered        + button "Track order"
//   order_cancelled        Hi {{1}} … order {{2}} … refund of ₹{{3}}
//   new_order_alert        New order {{1}} … ₹{{2}} … {{3}} from {{4}} … {{5}}   → the numbers in Admin → Shop Settings
// Switched on/off per message in Admin → App → Shop Settings → WhatsApp order messages.
// Uses the WhatsApp keys already in Vercel (WA_ACCESS_TOKEN, WA_PHONE_NUMBER_ID). Never breaks an order.
import type { AppOrder } from '@/lib/appOrders'
import { readAppOrders, updateAppOrder } from '@/lib/appOrders'
import { readShopSettings } from '@/lib/shopSettings'
import { waEnv } from '@/lib/whatsapp'

export type OrderWaKind = 'placed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'rejected'

const TEMPLATE: Record<OrderWaKind, string> = {
  placed: 'order_placed',
  shipped: 'order_shipped',
  out_for_delivery: 'order_out_for_delivery',
  delivered: 'order_delivered',
  rejected: 'order_cancelled',
}
const HAS_TRACK_BUTTON: OrderWaKind[] = ['shipped', 'out_for_delivery', 'delivered']

export const waReady = () => { const { token, phoneId } = waEnv(); return Boolean(token && phoneId) }

/** WhatsApp number: digits only, 10-digit Indian numbers get 91 in front */
export function waNumber(v: unknown): string {
  let d = String(v ?? '').replace(/\D/g, '')
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (d.length === 10) d = '91' + d
  return d.length >= 11 && d.length <= 15 ? d : ''
}

// a template value can't be empty and can't hold new lines, tabs or long runs of spaces
const val = (v: unknown, fallback = '-') => {
  const s = String(v ?? '').replace(/[\n\r\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 120)
  return s || fallback
}
const amount = (n: unknown) => String(Math.round((Number(n) || 0) * 100) / 100)
const firstName = (o: AppOrder) => val(String(o.customer_name || '').split(' ')[0], 'there')
const cityOf = (o: AppOrder) => {
  if (o.city) return val(o.city)
  // older orders: address is "name, phone, house, road, city, state, pincode"
  const parts = String(o.shipping_address || '').split(',').map((x) => x.trim()).filter(Boolean)
  return parts.length >= 3 ? val(parts[parts.length - 3]) : '-'
}

// remember what was sent on the order (reads it fresh so two marks never overwrite each other)
async function markSent(orderId: string, key: string) {
  try {
    const cur = (await readAppOrders()).find((x) => x.order_id === orderId)
    await updateAppOrder(orderId, { wa_sent: { ...(cur?.wa_sent || {}), [key]: new Date().toISOString() } })
  } catch {}
}

async function sendTemplate(to: string, name: string, bodyParams: string[], buttonParam?: string) {
  const { token, phoneId } = waEnv()
  const components: any[] = [{ type: 'body', parameters: bodyParams.map((t) => ({ type: 'text', text: t })) }]
  if (buttonParam) components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: buttonParam }] })
  const r = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name, language: { code: 'en' }, components } }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) {
    const j: any = await r.json().catch(() => ({}))
    throw new Error(j?.error?.message || `WhatsApp ${r.status}`)
  }
}

/** Customer message for this order step (each step is sent once per order). */
export async function sendOrderWhatsApp(o: AppOrder | null | undefined, kind: OrderWaKind) {
  try {
    if (!o || !waReady()) return
    const s = await readShopSettings()
    if (!s.waOrderMessages?.[kind]) return
    if (o.wa_sent?.[kind]) return
    const to = waNumber(o.customer_phone)
    if (!to) return
    const awb = String(o.awb_code || '').trim()
    if (HAS_TRACK_BUTTON.includes(kind) && !awb) return // the Track order button needs the courier tracking number
    const name = firstName(o), id = val(o.order_id)
    const params =
      kind === 'placed' ? [name, id, amount(o.total || o.total_amount)]
      : kind === 'shipped' ? [name, id, val(o.courier_name, 'our courier partner')]
      : kind === 'rejected' ? [name, id, amount(o.total || o.total_amount)]
      : [name, id]
    await sendTemplate(to, TEMPLATE[kind], params, HAS_TRACK_BUTTON.includes(kind) ? awb : undefined)
    await markSent(o.order_id, kind)
  } catch (e) {
    console.error('[WhatsApp order message]', kind, o?.order_id, (e as any)?.message)
  }
}

/** "New order" alert to the shop's own numbers (Admin → Shop Settings). */
export async function sendNewOrderAlert(o: AppOrder | null | undefined) {
  try {
    if (!o || !waReady()) return
    const s = await readShopSettings()
    if (!s.waOrderMessages?.alert || !s.waAlertNumbers?.length) return
    if (o.wa_sent?.alert) return
    const pay = /cod/i.test(String(o.payment_method)) || o.paymentStatus === 'cod' ? 'COD' : 'Online'
    const params = [val(o.order_id), amount(o.total || o.total_amount), val(o.customer_name, 'Customer'), cityOf(o), pay]
    for (const n of s.waAlertNumbers) {
      try { await sendTemplate(n, 'new_order_alert', params) } catch (e) { console.error('[WhatsApp alert]', n.slice(-4), (e as any)?.message) }
    }
    await markSent(o.order_id, 'alert')
  } catch (e) {
    console.error('[WhatsApp alert]', o?.order_id, (e as any)?.message)
  }
}

/** Placed = customer message + shop alert */
export async function sendOrderPlacedWhatsApp(o: AppOrder | null | undefined) {
  await sendOrderWhatsApp(o, 'placed')
  await sendNewOrderAlert(o)
}
