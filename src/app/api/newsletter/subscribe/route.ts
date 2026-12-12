import { NextResponse } from 'next/server';
import { clean } from '@/lib/reviewInbox';
import { readSubscribers, writeSubscribers } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';

// Public: website footer newsletter form. Saves the email once (duplicates are ignored).
export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}));
    if (String(b.website ?? '').trim()) return NextResponse.json({ success: true }); // spam trap field
    const email = clean(b.email, 100).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ success: false, error: 'Please enter a valid email.' }, { status: 400 });
    }
    const items = await readSubscribers();
    if (!items.some((x) => x.email === email)) {
      if (items.length >= 20000) return NextResponse.json({ success: false, error: 'Please try again later.' }, { status: 429 });
      items.unshift({ email, source: clean(b.source, 20) || 'website', createdAt: new Date().toISOString() });
      await writeSubscribers(items);
    }
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not subscribe' }, { status: 500 });
  }
}
