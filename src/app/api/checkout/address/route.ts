import { NextResponse } from 'next/server'
import { readCustomer, privateDocId } from '@/lib/customerAuth'
import { readDoc, writeDoc } from '@/lib/reviewInbox'

export const dynamic = 'force-dynamic'

const clean = (v: any, n: number) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, n)
const shape = (a: any) => ({
  name: clean(a?.name, 80),
  phone: clean(a?.phone, 20),
  altPhone: clean(a?.altPhone, 20),
  pincode: clean(a?.pincode, 10),
  city: clean(a?.city, 60),
  state: clean(a?.state, 60),
  house: clean(a?.house, 160),
  road: clean(a?.road, 200),
  type: ['HOME', 'OFFICE', 'OTHER'].includes(String(a?.type || '').toUpperCase()) ? String(a.type).toUpperCase() : 'HOME',
})
// same house + road + pincode + phone = the same address
const sameKey = (a: any) =>
  [a?.house, a?.road, a?.pincode, String(a?.phone || '').replace(/\D/g, '').slice(-10)]
    .map((x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''))
    .join('|')

// App checkout, step 1 → the customer's default saved address, to fill the form on a new phone.
// Uses the same private list as /api/me/addresses.
export async function GET(request: Request) {
  const c = await readCustomer(request)
  if (!c) return NextResponse.json({ success: false, relogin: true, error: 'Please log in' }, { status: 401 })
  const d = await readDoc(await privateDocId('addr', c.uid)).catch(() => null)
  const items: any[] = Array.isArray(d?.items) ? d.items : []
  const a = items.find((x) => x?.isDefault) || items[0] || null
  return NextResponse.json(
    { success: true, address: a ? { id: clean(a.id, 40), ...shape(a) } : {}, settings: {} },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

// App checkout → remember the address this order goes to. An address already in the list is not added twice.
export async function POST(request: Request) {
  const c = await readCustomer(request)
  if (!c) return NextResponse.json({ success: false, relogin: true, error: 'Please log in' }, { status: 401 })
  try {
    const a = shape(await request.json().catch(() => ({})))
    if (!a.house || !/^\d{6}$/.test(a.pincode)) {
      return NextResponse.json({ success: false, error: 'Please fill in the address and a 6-digit pincode.' }, { status: 400 })
    }
    const id = await privateDocId('addr', c.uid)
    const d = await readDoc(id).catch(() => null)
    const items: any[] = Array.isArray(d?.items) ? d.items : []
    const same = items.find((x) => sameKey(x) === sameKey(a))
    if (same) return NextResponse.json({ success: true, id: clean(same.id, 40) })
    const next = { id: `a${Date.now()}`, ...a, isDefault: items.length === 0 }
    await writeDoc(id, { version: 1, items: [next, ...items].slice(0, 20), updatedAt: new Date().toISOString() })
    return NextResponse.json({ success: true, id: next.id })
  } catch {
    return NextResponse.json({ success: false, error: 'Could not save the address. Please try again.' }, { status: 500 })
  }
}
