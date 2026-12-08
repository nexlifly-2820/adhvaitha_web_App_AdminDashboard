import { NextResponse } from 'next/server'
import { readHomeRails, writeHomeRails, DEFAULT_HOME_RAILS } from '@/lib/homeRails'

export const dynamic = 'force-dynamic'

// Admin → Website home page (protected by the admin login in middleware)
export async function GET() {
  return NextResponse.json({ success: true, data: await readHomeRails(), defaults: DEFAULT_HOME_RAILS })
}

export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}))
    return NextResponse.json({ success: true, data: await writeHomeRails(b) })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not save' }, { status: 500 })
  }
}
