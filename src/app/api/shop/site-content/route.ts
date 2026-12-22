import { NextResponse } from 'next/server'
import { readSiteContent } from '@/lib/siteContent'

export const dynamic = 'force-dynamic'

// Website + app read their section words, pictures, on/off switches and bowl photos here.
// Only what the admin changed is sent; everything else keeps today's built-in content.
export async function GET() {
  const data = await readSiteContent()
  return NextResponse.json({ success: true, ...data }, {
    headers: { 'Cache-Control': 'public, max-age=60', 'Access-Control-Allow-Origin': '*' },
  })
}
