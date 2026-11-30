import { NextResponse } from 'next/server';
import { readCustomer } from '@/lib/customerAuth';
import { readAppOrders, updateAppOrder } from '@/lib/appOrders';
import { readInbox, writeInbox, clean } from '@/lib/reviewInbox';

export const dynamic = 'force-dynamic';

// App → POST /api/orders/{id}/rate  { stars: 1-5 }   (needs the login token, order must be delivered)
// Saves the rating on the order and puts it in the admin Reviews inbox (pending until approved).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cust = await readCustomer(request);
  if (!cust) return NextResponse.json({ success: false, error: 'Please log in again' }, { status: 401 });
  const { id } = await params;
  const o = (await readAppOrders()).find((x) => x.order_id === id);
  if (!o || o.user_id !== cust.uid) return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
  if (!/deliver/i.test(String(o.status))) return NextResponse.json({ success: false, error: 'You can rate after delivery' }, { status: 409 });
  const b = await request.json().catch(() => ({}));
  const stars = Math.round(Number(b?.stars));
  if (!(stars >= 1 && stars <= 5)) return NextResponse.json({ success: false, error: 'Stars must be 1 to 5' }, { status: 400 });
  const now = new Date().toISOString();
  await updateAppOrder(id, { rating: stars, rated_at: now });

  try {
    const items = await readInbox();
    const rid = `rate-${id}`;
    const first = (o.items || [])[0];
    const entry = {
      id: rid,
      name: clean(o.customer_name || 'Customer', 60),
      city: '',
      phone: clean(o.customer_phone || '', 20),
      productId: '',
      productName: clean(first?.name || `Order ${id}`, 80),
      stars,
      text: clean(`Rated order ${id} ${'★'.repeat(stars)}`, 200),
      status: 'pending' as const,
      verified: true,
      createdAt: now,
    };
    const i = items.findIndex((x) => x.id === rid);
    if (i >= 0) items[i] = { ...items[i], stars, text: entry.text, status: 'pending', createdAt: now };
    else items.unshift(entry);
    await writeInbox(items.slice(0, 500));
  } catch { /* rating is still saved on the order */ }

  return NextResponse.json({ success: true, rating: stars });
}
