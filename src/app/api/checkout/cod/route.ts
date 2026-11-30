import { NextResponse } from 'next/server';
import { orderFromCheckout, upsertAppOrder, mirrorToOrdersPhp } from '@/lib/appOrders';
import { notifyUser } from '@/lib/fcm';
import { guardCheckout } from '@/lib/checkoutGuard';
import { readDoc } from '@/lib/reviewInbox';
import { sendOrderEmail } from '@/lib/orderEmail';
import { readShopSettings, pinMatches } from '@/lib/shopSettings';

export const dynamic = 'force-dynamic';

// App → Cash on Delivery order.
export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}));
    const order = orderFromCheckout(b, 'COD');
    if (order.source === 'web') {
      const store = await readDoc('web_store').catch(() => null);
      if (store?.codEnabled === false) return NextResponse.json({ success: false, error: 'Cash on Delivery is not available on the website right now. Please pay online.' }, { status: 400 });
    }
    const pin = String(b?.address?.pincode || '').replace(/\D/g, '');
    if (pin) {
      const ss = await readShopSettings();
      if (pinMatches(ss.blockedPincodes, pin)) return NextResponse.json({ success: false, error: `Sorry, we don't deliver to ${pin} yet` }, { status: 400 });
      if (pinMatches(ss.codBlockedPincodes, pin)) return NextResponse.json({ success: false, error: `Cash on Delivery is not available for ${pin}. Please pay online.` }, { status: 400 });
    }
    const stop = await guardCheckout(request, b, order);
    if (stop) return stop;
    if (!order.items.length) return NextResponse.json({ success: false, error: 'Your cart is empty' }, { status: 400 });
    await upsertAppOrder(order);
    await mirrorToOrdersPhp(order);
    await notifyUser(order.user_id, { title: 'Order placed 🎉', body: `Thank you! Order ${order.order_id} is confirmed — pay ₹${Math.round(order.total)} on delivery.`, data: { orderId: order.order_id, type: 'order_placed' } });
    await sendOrderEmail(order, 'placed');
    return NextResponse.json({ success: true, order: { id: order.order_id, orderId: order.order_id, status: 'Placed', paymentMethod: 'Cash on Delivery', total: order.total } });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not place the order' }, { status: 500 });
  }
}
