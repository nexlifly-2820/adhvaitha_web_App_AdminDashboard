import { NextResponse } from 'next/server'
import { readAlerts, writeAlerts } from '@/lib/stockAlerts'

export const dynamic = 'force-dynamic'

// Website → POST { email, product, size }: tell me when this size is back.
export async function POST(request: Request) {
  const b = await request.json().catch(() => ({}))
  const email = String(b?.email || '').trim().toLowerCase().slice(0, 120)
  const product = String(b?.product || '').replace(/[<>]/g, '').trim().slice(0, 100)
  const size = String(b?.size || '').replace(/[<>]/g, '').trim().slice(0, 30)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 })
  if (!product) return NextResponse.json({ success: false, error: 'Product missing' }, { status: 400 })
  const items = await readAlerts()
  const open = items.filter((x) => !x.notifiedAt)
  if (open.some((x) => x.email === email && x.product === product && x.size === size)) {
    return NextResponse.json({ success: true, message: 'You are already on the list — we will email you.' })
  }
  if (open.length >= 2500) return NextResponse.json({ success: false, error: 'Please try again later.' }, { status: 429 })
  items.unshift({ id: `sa${Date.now()}${Math.floor(Math.random() * 1000)}`, email, product, size, createdAt: new Date().toISOString() })
  await writeAlerts(items)
  return NextResponse.json({ success: true, message: 'Done! We will email you as soon as it is back.' })
}
