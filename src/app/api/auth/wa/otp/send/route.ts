import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { sendOtpTemplate } from '@/lib/whatsapp'
import { newId, newSecret, otpHash, readMode, readSessions, writeSessions, TTL } from '@/lib/waLogin'

export const dynamic = 'force-dynamic'

// "WhatsApp OTP" mode (turn on in admin only after the ambhujakshi_otp template is APPROVED).
export async function POST(request: Request) {
  try {
    if ((await readMode()) !== 'wa_otp') return NextResponse.json({ success: false, error: 'WhatsApp OTP is not switched on.' }, { status: 403 })
    const b = await request.json().catch(() => ({}))
    let phone = String(b?.phone || '').replace(/\D/g, '')
    if (phone.length === 10) phone = '91' + phone
    if (!/^91[6-9]\d{9}$/.test(phone)) return NextResponse.json({ success: false, error: 'Enter a valid 10-digit mobile number.' }, { status: 400 })
    const name = String(b?.name || '').replace(/[<>]/g, '').trim().slice(0, 60)
    const all = await readSessions()
    const now = Date.now()
    const recent = all.filter((s) => s.mode === 'wa_otp' && s.phone === phone && s.exp > now - TTL)
    if (recent.some((s) => s.exp - TTL > now - 30_000)) return NextResponse.json({ success: false, error: 'Please wait 30 seconds before asking for a new code.' }, { status: 429 })
    if (recent.length >= 5) return NextResponse.json({ success: false, error: 'Too many codes asked. Please try again later.' }, { status: 429 })
    const code = String(crypto.randomInt(100000, 1000000))
    await sendOtpTemplate(phone, code)
    const s = { id: newId(), secret: newSecret(), code: '', name, exp: now + TTL, mode: 'wa_otp' as const, phone, otpHash: otpHash(phone, code), tries: 0 }
    await writeSessions([...all.filter((x) => x.exp > now), s])
    return NextResponse.json({ success: true, session: s.id, secret: s.secret, message: 'Code sent on WhatsApp' })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: 'Could not send the WhatsApp code. Please try again.' }, { status: 502 })
  }
}
