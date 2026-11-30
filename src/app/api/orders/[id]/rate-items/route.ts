import { NextResponse } from 'next/server';
import { readCustomer } from '@/lib/customerAuth';
import { readAppOrders, updateAppOrder } from '@/lib/appOrders';
import { readInbox, writeInbox, clean } from '@/lib/reviewInbox';

export const dynamic = 'force-dynamic';

// the app's id for an item: product name in lower case, spaces → _
const slug = (s: string) => String(s || '').toLowerCase().replace(/ /g, '_');

// App → POST /api/orders/{id}/rate-items  { ratings: { "<productId>": 1-5, ... } }  (login token, delivered orders only)
// Saves each jar's stars on the order and puts them in Admin → Reviews (pending until approved).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cust = await readCustomer(request);
  if (!cust) return NextResponse.json({ success: false, error: 'Please log in again' }, { status: 401 });
  const { id } = await params;
  const o = (await readAppOrders()).find((x) => x.order_id === id);
  if (!o || o.user_id !== cust.uid) return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
  if (!/deliver/i.test(String(o.status))) return NextResponse.json({ success: false, error: 'You can rate after delivery' }, { status: 409 });

  const b = await request.json().catch(() => ({}));
  const names = new Map((o.items || []).map((i) => [slug(i.name), i.name] as [string, string]));
  const given: Record<string, number> = { ...(o.item_ratings && typeof o.item_ratings === 'object' ? o.item_ratings : {}) };
  for (const [k, v] of Object.entries(b?.ratings && typeof b.ratings === 'object' ? b.ratings : {})) {
    const stars = Math.round(Number(v));
    if (names.has(k) && stars >= 1 && stars <= 5) given[k] = stars;
  }
  if (!Object.keys(given).length) return NextResponse.json({ success: false, error: 'Nothing to save' }, { status: 400 });
  const now = new Date().toISOString();
  await updateAppOrder(id, { item_ratings: given, items_rated_at: now });

  try {
    const inbox = await readInbox();
    for (const [k, stars] of Object.entries(given)) {
      const rid = `rate-${id}-${k}`.slice(0, 120);
      const name = names.get(k) || k;
      const text = clean(`Rated ${name} ${'★'.repeat(stars)} (order ${id})`, 200);
      const i = inbox.findIndex((x) => x.id === rid);
      if (i >= 0) {
        if (inbox[i].stars !== stars) inbox[i] = { ...inbox[i], stars, text, status: 'pending', createdAt: now };
      } else {
        inbox.unshift({
          id: rid, name: clean(o.customer_name || 'Customer', 60), city: '', phone: clean(o.customer_phone || '', 20),
          productId: k, productName: clean(name, 80), stars, text, status: 'pending', verified: true, createdAt: now,
        });
      }
    }
    await writeInbox(inbox.slice(0, 500));
  } catch { /* stars are still saved on the order */ }

  return NextResponse.json({ success: true, itemRatings: given });
}
