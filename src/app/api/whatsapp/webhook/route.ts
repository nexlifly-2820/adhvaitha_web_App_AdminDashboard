import { NextResponse } from 'next/server'
import { sendText, validSignature, waEnv } from '@/lib/whatsapp'
import { readSessions, writeSessions } from '@/lib/waLogin'

export const dynamic = 'force-dynamic'

// Meta "Configure webhooks": Callback URL = https://admin.adhvaithafoods.in/api/whatsapp/webhook
// Verify token = the same word saved as WA_VERIFY_TOKEN in Vercel.
export async function GET(request: Request) {
  const u = new URL(request.url)
  const { verifyToken } = waEnv()
  if (u.searchParams.get('hub.mode') === 'subscribe' && verifyToken && u.searchParams.get('hub.verify_token') === verifyToken) {
    return new Response(u.searchParams.get('hub.challenge') || '', { status: 200 })
  }
  return new Response('Forbidden', { status: 403 })
}

// Incoming WhatsApp messages. Only signed requests from Meta are trusted.
export async function POST(request: Request) {
  const raw = await request.text()
  if (!validSignature(raw, request.headers.get('x-hub-signature-256'))) {
    return new Response('Bad signature', { status: 401 })
  }
  try {
    const body = JSON.parse(raw)
    const msgs: { from: string; text: string; name: string }[] = []
    for (const e of body?.entry || []) for (const c of e?.changes || []) {
      const names: Record<string, string> = {}
      for (const ct of c?.value?.contacts || []) if (ct?.wa_id) names[String(ct.wa_id)] = String(ct?.profile?.name || '')
      for (const m of c?.value?.messages || []) {
        const t = m?.type === 'text' ? m?.text?.body : m?.button?.text || ''
        if (m?.from && t) msgs.push({ from: String(m.from).replace(/\D/g, ''), text: String(t), name: (names[String(m.from)] || '').replace(/[<>]/g, '').slice(0, 60) })
      }
    }
    if (!msgs.length) return NextResponse.json({ ok: true })

    const all = await readSessions()
    const now = Date.now()
    let changed = false
    for (const m of msgs) {
      const code = m.text.match(/\b(\d{6})\b/)?.[1]
      if (!code) continue
      const s = all.find((x) => x.code === code && !x.phone && !x.done && x.exp > now && x.mode === 'wa_verify')
      if (!s) {
        await sendText(m.from, 'This login code has expired or is not valid. Please tap "Login with WhatsApp" in the Ambhujakshi app again.').catch(() => {})
        continue
      }
      s.phone = m.from
      if (!s.name && m.name) s.name = m.name
      changed = true
      await sendText(m.from, '✅ You are now logged in to Ambhujakshi. You can go back to the app.').catch(() => {})
    }
    if (changed) await writeSessions(all)
  } catch {
    // always answer 200 so Meta does not keep retrying a broken message
  }
  return NextResponse.json({ ok: true })
}
