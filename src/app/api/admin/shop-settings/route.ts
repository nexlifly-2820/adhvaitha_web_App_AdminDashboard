import { NextResponse } from 'next/server'
import { readShopSettings, writeShopSettings } from '@/lib/shopSettings'
import { emailReady } from '@/lib/orderEmail'
import { waReady } from '@/lib/orderWhatsApp'

export const dynamic = 'force-dynamic'

// Admin → Shop Settings (protected by the admin login in middleware)
export async function GET() {
  return NextResponse.json({ success: true, data: await readShopSettings(), emailReady: emailReady(), waReady: waReady() })
}

export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}))
    const data = await writeShopSettings(b)
    return NextResponse.json({ success: true, data })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not save' }, { status: 500 })
  }
}
