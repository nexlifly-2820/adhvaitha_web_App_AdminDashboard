import { NextResponse } from 'next/server'
import { readSiteContent, writeSiteContent, SCHEMA } from '@/lib/siteContent'

export const dynamic = 'force-dynamic'

// Admin → Website & App Content (protected by the admin login in middleware)
export async function GET() {
  return NextResponse.json({ success: true, data: await readSiteContent(), schema: SCHEMA })
}

export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}))
    return NextResponse.json({ success: true, data: await writeSiteContent(b) })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not save' }, { status: 500 })
  }
}
