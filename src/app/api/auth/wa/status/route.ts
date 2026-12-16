import { NextResponse } from 'next/server'
import { issuePhoneToken, uidForPhone } from '@/lib/customerAuth'
import { readSessions, writeSessions } from '@/lib/waLogin'

export const dynamic = 'force-dynamic'

// App / website polls this every 2–3 s after opening WhatsApp.
// pending → still waiting; verified → returns the login token once (then the session is closed).
export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}))
    const id = String(b?.session || ''), secret = String(b?.secret || '')
    const all = await readSessions()
    const s = all.find((x) => x.id === id && x.secret === secret)
    if (!s) return NextResponse.json({ success: false, status: 'invalid', error: 'Login session not found. Please try again.' }, { status: 404 })
    if (s.done) return NextResponse.json({ success: false, status: 'used', error: 'Already logged in. Please start again.' }, { status: 410 })
    if (!s.phone) {
      if (s.exp < Date.now()) return NextResponse.json({ success: false, status: 'expired', error: 'This code expired. Please try again.' }, { status: 410 })
      return NextResponse.json({ success: true, status: 'pending' })
    }
    s.done = true
    s.exp = Math.min(s.exp, Date.now() + 60_000)
    await writeSessions(all)
    return NextResponse.json({
      success: true,
      status: 'verified',
      token: await issuePhoneToken(s.phone, s.name),
      user: { id: uidForPhone(s.phone), phone: s.phone, email: '', name: s.name },
    })
  } catch {
    return NextResponse.json({ success: false, status: 'error', error: 'Could not check login. Please try again.' }, { status: 500 })
  }
}
