import { NextResponse } from 'next/server';
import { BIGROCK_API_URL } from '@/lib/api-client';

export const dynamic = 'force-dynamic';

// App product page → details saved in Admin → Products (rating and reviews only from real approved letters).
// If the details can't be loaded the app shows its own copy of the product, so errors stay short.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const targetUrl = `${BIGROCK_API_URL}/product_detail.php?action=app_detail&id=${encodeURIComponent(id)}`;
    const res = await fetch(targetUrl, {
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || typeof data !== 'object') {
      const status = res.status === 404 ? 404 : 502;
      return NextResponse.json({ success: false, error: status === 404 ? 'Product not found' : 'Product details are not available right now' }, { status });
    }
    return NextResponse.json(data, { status: 200 });
  } catch {
    return NextResponse.json({ success: false, error: 'Product details are not available right now' }, { status: 502 });
  }
}
