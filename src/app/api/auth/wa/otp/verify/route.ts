import { NextResponse } from 'next/server'
import { issuePhoneToken, uidForPhone } from '@/lib/customerAuth'
import { otpHash, readSessions, writeSessions } from '@/lib/waLogin'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}))
    const id = String(b?.session || ''), secret = String(b?.secret || '')
    const code = String(b?.otp || '').replace(/\D/g, '')
    const all = await readSessions()
    const s = all.find((x) => x.id === id && x.secret === secret && x.mode === 'wa_otp')
    if (!s || !s.phone || s.done) return NextResponse.json({ success: false, error: 'Please ask for a new code.' }, { status: 404 })
    if (s.exp < Date.now()) return NextResponse.json({ success: false, error: 'This code has expired. Tap "Resend".' }, { status: 410 })
    if ((s.tries || 0) >= 5) return NextResponse.json({ success: false, error: 'Too many wrong tries. Tap "Resend".' }, { status: 429 })
    if (otpHash(s.phone, code) !== s.otpHash) {
      s.tries = (s.tries || 0) + 1
      await writeSessions(all)
      return NextResponse.json({ success: false, error: 'Wrong code, please try again.' }, { status: 401 })
    }
    s.done = true
    await writeSessions(all)
    return NextResponse.json({ success: true, token: await issuePhoneToken(s.phone, s.name), user: { id: uidForPhone(s.phone), phone: s.phone, email: '', name: s.name } })
  } catch {
    return NextResponse.json({ success: false, error: 'Could not check the code. Please try again.' }, { status: 500 })
  }
}
