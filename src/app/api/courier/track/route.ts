import { NextResponse } from 'next/server';
import { readAppOrders, updateAppOrder } from '@/lib/appOrders';
import { mapCourierStatus } from '@/lib/shiprocket';
import { notifyUser } from '@/lib/fcm';
import { sendOrderWhatsApp } from '@/lib/orderWhatsApp';

export const dynamic = 'force-dynamic';

const TEXT: Record<string, [string, string]> = {
  shipped: ['On the way 🚚', 'Your order has been picked up by the courier'],
  out_for_delivery: ['Out for delivery 🛵', 'Your order will reach you today'],
  delivered: ['Delivered 💛', 'Enjoy your homemade treats! Tap to rate your order'],
  returned: ['Order returned', 'Your parcel came back to us. We will contact you about it'],
};
const RANK: Record<string, number> = { pending: 0, placed: 0, accepted: 1, packing: 2, shipped: 3, out_for_delivery: 4, delivered: 5, returned: 6 };

// Shiprocket → Settings → Webhooks:  URL https://admin.adhvaithafoods.in/api/courier/track
// token = SHIPROCKET_WEBHOOK_TOKEN (Shiprocket sends it in the x-api-key header)
export async function POST(request: Request) {
  const want = String(process.env.SHIPROCKET_WEBHOOK_TOKEN || '').trim();
  const auth = String(request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const got = String(request.headers.get('x-api-key') || auth || new URL(request.url).searchParams.get('token') || '').trim();
  if (!want) return NextResponse.json({ ok: false, error: 'SHIPROCKET_WEBHOOK_TOKEN is not set on the admin (Vercel) — add it and redeploy' }, { status: 401 });
  if (got !== want) return NextResponse.json({ ok: false, error: 'token does not match' }, { status: 401 });

  const b = await request.json().catch(() => ({}));
  const awb = String(b?.awb || '');
  const ref = String(b?.order_id || '');
  const courierStatus = String(b?.current_status || b?.shipment_status || '');
  const orders = await readAppOrders();
  const o = orders.find((x) => (awb && String(x.awb_code) === awb) || (ref && x.order_id === ref));
  if (!o) return NextResponse.json({ ok: true, note: 'order not found' }); // always 200 so Shiprocket keeps sending

  const events = Array.isArray(o.tracking_events) ? o.tracking_events : [];
  const ev = { status: courierStatus, location: String(b?.scans?.slice?.(-1)?.[0]?.location || b?.current_location || ''), at: String(b?.current_timestamp || new Date().toISOString()) };
  const patch: Record<string, any> = {
    courier_status: courierStatus,
    tracking_events: [...events.filter((e: any) => e.status !== ev.status), ev].slice(-25),
    etd: b?.etd || o.etd || '',
  };
  if (awb && !o.awb_code) patch.awb_code = awb;
  if (b?.courier_name) patch.courier_name = b.courier_name;
  if (/PICKED|IN TRANSIT|SHIPPED|OUT FOR|DELIVERED/i.test(courierStatus)) patch.picked_up = true;
  if (/RTO/i.test(courierStatus)) patch.rto = true;
  if (/UNDELIVERED|NDR|FAILED/i.test(courierStatus)) patch.delivery_attempt_failed = true;

  const next = mapCourierStatus(courierStatus);
  const cur = String(o.status || '').toLowerCase();
  const moved = next && !/rejected|cancel/.test(cur) && (RANK[next] ?? -1) > (RANK[cur] ?? -1);
  if (moved) {
    patch.status = next;
    if (next === 'delivered') {
      patch.delivered_at = new Date().toISOString();
      if (o.paymentStatus === 'cod') { patch.paymentStatus = 'paid'; patch.cod_collected = true; patch.cod_collected_at = patch.delivered_at; }
    }
    if (next === 'returned') patch.returned_at = new Date().toISOString();
  }
  const saved = await updateAppOrder(o.order_id, patch);
  if (moved && saved && TEXT[next]) {
    try { await notifyUser(saved.user_id, { title: TEXT[next][0], body: `${TEXT[next][1]} · ${saved.order_id}`, data: { orderId: saved.order_id, type: 'order_status' } }); } catch {}
    if (next === 'shipped' || next === 'out_for_delivery' || next === 'delivered') await sendOrderWhatsApp(saved, next);
  }
  // order was marked shipped by hand before the tracking number existed → send the WhatsApp message now (sent once)
  if (!moved && saved && (saved.status === 'shipped' || saved.status === 'out_for_delivery') && saved.awb_code) await sendOrderWhatsApp(saved, saved.status as any);
  return NextResponse.json({ ok: true });
}

export async function GET() { return NextResponse.json({ ok: true }); }
