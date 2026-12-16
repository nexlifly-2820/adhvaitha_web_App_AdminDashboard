import { NextResponse } from 'next/server'
import { readDoc, writeDoc } from '@/lib/reviewInbox'
import { waEnv } from '@/lib/whatsapp'

export const dynamic = 'force-dynamic'

// Admin only (middleware). Which WhatsApp login the app and website use + setup check (no secrets shown).
export async function GET() {
  const d = await readDoc('login_method')
  const e = waEnv()
  return NextResponse.json({
    success: true,
    mode: d?.mode === 'wa_otp' ? 'wa_otp' : 'wa_verify',
    whatsappEnabled: d?.whatsappEnabled !== false,
    setup: {
      WA_ACCESS_TOKEN: !!e.token, WA_PHONE_NUMBER_ID: !!e.phoneId, WA_APP_SECRET: !!e.appSecret,
      WA_VERIFY_TOKEN: !!e.verifyToken, number: e.number, otpTemplate: e.otpTemplate,
    },
  })
}

export async function PUT(request: Request) {
  const b = await request.json().catch(() => ({}))
  const mode = b?.mode === 'wa_otp' ? 'wa_otp' : 'wa_verify'
  const whatsappEnabled = b?.whatsappEnabled !== false
  await writeDoc('login_method', { version: 1, mode, whatsappEnabled, updatedAt: new Date().toISOString() })
  return NextResponse.json({ success: true, mode, whatsappEnabled })
}
