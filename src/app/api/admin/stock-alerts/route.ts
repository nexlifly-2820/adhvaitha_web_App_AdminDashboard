import { NextResponse } from 'next/server'
import { readAlerts, writeAlerts } from '@/lib/stockAlerts'
import { emailReady } from '@/lib/orderEmail'

export const dynamic = 'force-dynamic'

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
const SITE = 'https://adhvaithafoods.in'
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

// Admin → Shop Settings: waiting "back in stock" requests (protected by the admin login)
export async function GET() {
  const items = await readAlerts()
  return NextResponse.json({ success: true, emailReady: emailReady(), items: items.filter((x) => !x.notifiedAt) })
}

// POST { product, size? } → e-mail everyone waiting for it and mark them done   |   { id, action: 'delete' }
export async function POST(request: Request) {
  const b = await request.json().catch(() => ({}))
  const items = await readAlerts()
  if (b?.action === 'delete' && b?.id) {
    await writeAlerts(items.filter((x) => x.id !== b.id))
    return NextResponse.json({ success: true })
  }
  const product = String(b?.product || '')
  const size = b?.size == null ? null : String(b.size)
  const targets = items.filter((x) => !x.notifiedAt && x.product === product && (size === null || x.size === size))
  if (!targets.length) return NextResponse.json({ success: false, error: 'Nobody is waiting for this' }, { status: 404 })
  let sent = 0
  if (emailReady()) {
    for (const t of targets) {
      const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;background:#FFF8EC;padding:24px;border-radius:16px;color:#2A1A12">
        <h2 style="margin:0 0 8px;color:#123B2E">It’s back in stock! 🎉</h2>
        <p style="margin:0 0 16px">Good news — <b>${esc(t.product)}${t.size ? ` (${esc(t.size)})` : ''}</b> is back in Amma’s kitchen.</p>
        <a href="${SITE}/products/${slug(t.product)}" style="display:inline-block;background:#C4603A;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px">Order now</a>
        <p style="font-size:12px;color:#8A7660;margin-top:16px">You asked us to tell you when it was available. AmbhuJakshi · Adhvaitha Foods</p></div>`
      try {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: process.env.MAIL_FROM, to: [t.email], subject: `${t.product} is back in stock`, html }),
          signal: AbortSignal.timeout(8000),
        })
        if (r.ok) sent++
      } catch {}
    }
  }
  const now = new Date().toISOString()
  const ids = new Set(targets.map((t) => t.id))
  // without e-mail set up the list is only marked done (the admin contacts them another way)
  await writeAlerts(items.map((x) => (ids.has(x.id) && (sent > 0 || !emailReady()) ? { ...x, notifiedAt: now } : x)))
  return NextResponse.json({ success: true, sent, total: targets.length, emailReady: emailReady() })
}
