import { NextResponse } from 'next/server'
import { waEnv } from '@/lib/whatsapp'
import { newCode, newId, newSecret, readSessions, writeSessions, TTL } from '@/lib/waLogin'

export const dynamic = 'force-dynamic'

// App / website → start "Login with WhatsApp". Returns the code and a wa.me link that opens
// WhatsApp with "Ambhujakshi login code: 123456" ready to send to our business number.
export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}))
    const name = String(b?.name || '').replace(/[<>]/g, '').trim().slice(0, 60)
    const all = await readSessions()
    const now = Date.now()
    const live = all.filter((s) => s.exp > now)
    const code = newCode(new Set(live.map((s) => s.code)))
    const s = { id: newId(), secret: newSecret(), code, name, exp: now + TTL, mode: 'wa_verify' as const }
    await writeSessions([...live, s])
    const { number } = waEnv()
    const text = `Ambhujakshi login code: ${code}`
    return NextResponse.json({
      success: true,
      session: s.id,
      secret: s.secret,
      code,
      number,
      text,
      link: `https://wa.me/${number}?text=${encodeURIComponent(text)}`,
      expiresIn: TTL / 1000,
    })
  } catch {
    return NextResponse.json({ success: false, error: 'Could not start WhatsApp login. Please try again.' }, { status: 500 })
  }
}
