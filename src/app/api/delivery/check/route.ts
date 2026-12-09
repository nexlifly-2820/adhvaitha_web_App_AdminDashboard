import { NextResponse } from 'next/server'
import { checkDelivery } from '@/lib/deliveryCheck'

export const dynamic = 'force-dynamic'

// App / website → GET /api/delivery/check?pincode=500001
// { deliverable, cod, minDays, maxDays, fromDate, toDate, place, note, source }
export async function GET(request: Request) {
  const pin = String(new URL(request.url).searchParams.get('pincode') || '').replace(/\D/g, '')
  if (!/^[1-9]\d{5}$/.test(pin)) return NextResponse.json({ success: false, error: 'Enter a valid 6-digit pincode' }, { status: 400 })
  return NextResponse.json(await checkDelivery(pin))
}
