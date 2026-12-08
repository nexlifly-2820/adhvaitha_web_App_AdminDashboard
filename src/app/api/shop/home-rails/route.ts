import { NextResponse } from 'next/server'
import { readHomeRails } from '@/lib/homeRails'

export const dynamic = 'force-dynamic'

// Website home page → the shop row under the hero (Admin → App → Shop Settings → Website home page)
export async function GET() {
  const data = await readHomeRails()
  return NextResponse.json({ success: true, ...data }, { headers: { 'Cache-Control': 'public, max-age=60' } })
}
