// Order e-mails to the customer (placed / shipped / out for delivery / delivered / cancelled).
// Sent with Resend (https://resend.com). Vercel → Settings → Environment Variables:
//   RESEND_API_KEY   your Resend API key
//   MAIL_FROM        e.g.  AmbhuJakshi <orders@adhvaithafoods.in>   (a domain verified in Resend)
// Turn on/off in Admin → App → Shop Settings. Nothing is sent when the key is missing.
import type { AppOrder } from '@/lib/appOrders'
import { readShopSettings } from '@/lib/shopSettings'

export const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM)

export type OrderEmailKind = 'placed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'rejected'

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
const rs = (n: unknown) => '₹' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-IN')

const COPY: Record<OrderEmailKind, [string, string]> = {
  placed: ['Order placed 🎉', 'Thank you! Amma has your order and will start cooking soon.'],
  shipped: ['Your order is on the way 🚚', 'Your jars are packed safely and handed to the courier.'],
  out_for_delivery: ['Arriving today 🛵', 'Your order is out for delivery and will reach you today.'],
  delivered: ['Delivered 💛', 'Your order has been delivered. Hope every spoonful tastes like home! Open the app to rate it.'],
  rejected: ['Order cancelled', 'Your order was cancelled. If you paid online, the refund reaches your bank in 5–7 working days.'],
}

export async function sendOrderEmail(o: AppOrder | null | undefined, kind: OrderEmailKind) {
  try {
    if (!o || !emailReady()) return
    const to = String(o.email || '').trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return
    const s = await readShopSettings()
    if (!s.orderEmails) return
    const [title, line] = COPY[kind]
    const items = (o.items || [])
      .map((i) => `<tr><td style="padding:6px 0">${esc(i.name)}${i.weight ? ` · ${esc(i.weight)}` : ''} × ${esc(i.qty)}</td><td style="padding:6px 0;text-align:right">${rs((Number(i.price) || 0) * (Number(i.qty) || 1))}</td></tr>`)
      .join('')
    const track = o.awb_code
      ? `<p style="margin:14px 0 0"><a href="${esc(o.tracking_url || `https://shiprocket.co/tracking/${o.awb_code}`)}" style="color:#9E1424;font-weight:700">Track your parcel</a> · ${esc(o.courier_name || 'Courier')} · AWB ${esc(o.awb_code)}</p>`
      : ''
    const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;background:#FFF8EC;padding:24px;border-radius:16px;color:#2A1A12">
      <h2 style="margin:0 0 6px;color:#123B2E">${esc(title)}</h2>
      <p style="margin:0 0 16px">Hi ${esc(String(o.customer_name || '').split(' ')[0] || 'there')}, ${esc(line)}</p>
      <div style="background:#fff;border-radius:12px;padding:14px">
        <b>Order ${esc(o.order_id)}</b>
        <table style="width:100%;font-size:14px;margin-top:8px;border-collapse:collapse">${items}
          <tr><td style="padding-top:10px;border-top:1px solid #eee"><b>Total</b></td><td style="padding-top:10px;border-top:1px solid #eee;text-align:right"><b>${rs(o.total || o.total_amount)}</b></td></tr>
        </table>
        ${track}
      </div>
      <p style="font-size:12px;color:#8A7660;margin-top:16px">AmbhuJakshi · Adhvaitha Foods · Homemade with love</p>
    </div>`
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject: `${title} · ${o.order_id}`, html }),
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    /* an e-mail problem must never break the order */
  }
}
