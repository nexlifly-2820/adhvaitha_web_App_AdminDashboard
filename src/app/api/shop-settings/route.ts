import { NextResponse } from 'next/server'
import { readShopSettings } from '@/lib/shopSettings'

export const dynamic = 'force-dynamic'

// App → the shop settings it needs (no pincode lists; those are checked by /api/delivery/check)
export async function GET() {
  const s = await readShopSettings()
  return NextResponse.json(
    {
      success: true,
      minDays: s.minDays,
      maxDays: s.maxDays,
      deliveryNote: s.deliveryNote,
      giftEnabled: s.giftEnabled,
      popularSearches: s.popularSearches,
      fssai: s.fssai,
    },
    { headers: { 'Cache-Control': 'public, max-age=60' } },
  )
}
