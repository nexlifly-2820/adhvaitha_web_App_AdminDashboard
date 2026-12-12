import { NextResponse } from 'next/server';
import { readSubscribers, writeSubscribers } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';

// Admin only (protected by middleware): list subscribers, remove one.
export async function GET() {
  try {
    return NextResponse.json({ success: true, data: await readSubscribers() });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const email = String(new URL(request.url).searchParams.get('email') || '').toLowerCase();
    const items = await readSubscribers();
    await writeSubscribers(items.filter((x) => x.email !== email));
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Failed' }, { status: 500 });
  }
}
