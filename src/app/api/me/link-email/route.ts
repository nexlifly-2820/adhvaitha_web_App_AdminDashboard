import { NextResponse } from 'next/server'
import { readCustomer, privateDocId, uidForEmail } from '@/lib/customerAuth'
import { signToken } from '@/lib/authToken'
import { readDoc, writeDoc } from '@/lib/reviewInbox'
import { checkEmailOtp } from '@/lib/emailOtpCheck'
import { linkedUidForEmail, saveLink } from '@/lib/accountLinks'
import { moveOrders } from '@/lib/appOrders'

export const dynamic = 'force-dynamic'

const items = (d: any) => (Array.isArray(d?.items) ? d.items : [])

async function merge(kind: string, from: string, to: string, keyOf: (x: any) => string, max: number) {
  const a = items(await readDoc(await privateDocId(kind, to)))
  const b = items(await readDoc(await privateDocId(kind, from)))
  if (!b.length) return
  const seen = new Set(a.map(keyOf))
  const out = [...a]
  for (const x of b) if (!seen.has(keyOf(x))) { seen.add(keyOf(x)); out.push(x) }
  if (kind === 'addr' && out.filter((x: any) => x?.isDefault).length > 1) {
    let first = true
    for (const x of out) if (x?.isDefault) { if (!first) x.isDefault = false; first = false }
  }
  await writeDoc(await privateDocId(kind, to), { version: 1, items: out.slice(0, max), updatedAt: new Date().toISOString() })
}

// Website/app → a WhatsApp customer brings their older email account (orders, addresses, wishlist, cart) into it.
export async function POST(request: Request) {
  try {
    const c = await readCustomer(request)
    if (!c) return NextResponse.json({ success: false, relogin: true, error: 'Please log in' }, { status: 401 })
    if (!c.uid.startsWith('USER-PH-')) return NextResponse.json({ success: false, error: 'Please log in with WhatsApp first.' }, { status: 400 })
    const b = await request.json().catch(() => ({}))
    const email = String(b?.email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 })
    const already = await linkedUidForEmail(email)
    if (already && already !== c.uid) return NextResponse.json({ success: false, error: 'This email is already linked to another WhatsApp number.' }, { status: 409 })
    const bad = await checkEmailOtp(email, String(b?.otp || ''))
    if (bad) return NextResponse.json({ success: false, error: bad }, { status: 401 })

    const old = uidForEmail(email)
    const moved = await moveOrders(old, c.uid, email)
    await merge('addr', old, c.uid, (x) => `${x?.house}|${x?.pincode}|${x?.phone}`.toLowerCase(), 20)
    await merge('wish', old, c.uid, (x) => String(x?.name || '').toLowerCase(), 200)
    await merge('cart', old, c.uid, (x) => `${x?.name}|${x?.weight}`.toLowerCase(), 60)
    await saveLink(email, c.uid)

    const phone = c.phone || c.uid.slice(8)
    const name = c.name || ''
    return NextResponse.json({
      success: true,
      moved,
      token: await signToken({ k: 'cust', uid: c.uid, email, phone, name }, 180),
      user: { id: c.uid, email, phone, name },
    })
  } catch {
    return NextResponse.json({ success: false, error: 'Could not link the account. Please try again.' }, { status: 500 })
  }
}
