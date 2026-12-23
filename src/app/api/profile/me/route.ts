import { NextResponse } from 'next/server'
import { readCustomer, privateDocId } from '@/lib/customerAuth'
import { readDoc, writeDoc } from '@/lib/reviewInbox'
import { readAppOrders } from '@/lib/appOrders'

export const dynamic = 'force-dynamic'

const clean = (v: any, n: number) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, n)

// App → the logged-in customer's own profile, built only from their own saved data.
// Not logged in → 401 (never a sample profile).
export async function GET(request: Request) {
  const c = await readCustomer(request)
  if (!c) return NextResponse.json({ success: false, relogin: true, error: 'Please log in' }, { status: 401 })
  try {
    const [addrDoc, wishDoc, profDoc, orders] = await Promise.all([
      readDoc(await privateDocId('addr', c.uid)).catch(() => null),
      readDoc(await privateDocId('wish', c.uid)).catch(() => null),
      readDoc(await privateDocId('prof', c.uid)).catch(() => null),
      readAppOrders().catch(() => [] as any[]),
    ])
    const addrs: any[] = Array.isArray(addrDoc?.items) ? addrDoc.items : []
    const a = addrs.find((x) => x?.isDefault) || addrs[0] || null
    const mine = (orders as any[]).filter((o) => o?.user_id === c.uid && !/payment (pending|failed)/i.test(String(o?.status)))
    const first = mine.map((o) => String(o?.created_at || '')).filter(Boolean).sort()[0] || ''
    return NextResponse.json(
      {
        success: true,
        name: clean(profDoc?.name || c.name || a?.name || '', 60),
        phone: clean(c.phone ? `+${c.phone}` : a?.phone || '', 20),
        email: clean(c.email || '', 120),
        since: first ? first.slice(0, 4) : '',
        address: a ? [a.city, a.state].map((x: any) => clean(x, 60)).filter(Boolean).join(', ') : '',
        orders: mine.length,
        wishlist: Array.isArray(wishDoc?.items) ? wishDoc.items.length : 0,
        photoUrl: /^https:\/\//.test(String(profDoc?.photoUrl || '')) ? String(profDoc.photoUrl) : '',
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return NextResponse.json({ success: false, error: 'Could not load your profile. Please try again.' }, { status: 500 })
  }
}

// App → change the name or photo shown on the profile (saved privately for this customer).
export async function PUT(request: Request) {
  const c = await readCustomer(request)
  if (!c) return NextResponse.json({ success: false, relogin: true, error: 'Please log in' }, { status: 401 })
  try {
    const b = await request.json().catch(() => ({}))
    const id = await privateDocId('prof', c.uid)
    const cur = await readDoc(id).catch(() => null)
    const name = b?.name !== undefined ? clean(b.name, 60) : clean(cur?.name, 60)
    const photo = b?.photoUrl !== undefined ? String(b.photoUrl || '') : String(cur?.photoUrl || '')
    await writeDoc(id, { version: 1, name, photoUrl: /^https:\/\//.test(photo) ? photo.slice(0, 500) : '', updatedAt: new Date().toISOString() })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false, error: 'Could not save. Please try again.' }, { status: 500 })
  }
}
