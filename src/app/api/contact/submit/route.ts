import { NextResponse } from 'next/server';
import { clean } from '@/lib/reviewInbox';
import { readContacts, writeContacts, ContactItem } from '@/lib/contactInbox';

export const dynamic = 'force-dynamic';

// Public endpoint used by the app's Contact Us form and the website's Contact page (source: 'web').
// Messages show in Admin → Customer CRM → Support Inquiries.
export async function POST(request: Request) {
  try {
    const b = await request.json().catch(() => ({}));
    // Website contact form (no login): email is required instead of phone, and it is marked "[Website]".
    const fromWeb = b.source === 'web';
    if (fromWeb && String(b.website ?? '').trim()) return NextResponse.json({ success: true }); // spam trap field
    const userName = clean(b.name, 60);
    const email = clean(b.email, 80);
    const phone = clean(b.phone, 20).replace(/[^\d+ ]/g, '');
    const heard = clean(b.heardFrom, 120);
    const body = String(b.message ?? '').replace(/[<>]/g, '').trim().slice(0, 1500);
    const message = fromWeb ? `[Website] ${body}${heard ? `\n\nHeard about us: ${heard}` : ''}` : body;
    if (userName.length < 2) return NextResponse.json({ success: false, error: 'Please enter your name.' }, { status: 400 });
    if (fromWeb) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return NextResponse.json({ success: false, error: 'Please enter a valid email.' }, { status: 400 });
    } else if (phone.replace(/\D/g, '').length < 10) {
      return NextResponse.json({ success: false, error: 'Please enter a valid phone number.' }, { status: 400 });
    }
    if (body.length < 5) return NextResponse.json({ success: false, error: 'Please write your message.' }, { status: 400 });

    const items = await readContacts();
    if (items.filter((x) => x.status === 'pending').length >= 1000) {
      return NextResponse.json({ success: false, error: 'Too many messages waiting. Please call us.' }, { status: 429 });
    }
    if (items.some((x) => x.message === message && x.phone === phone && x.email === email)) {
      return NextResponse.json({ success: true, message: 'Already received' });
    }
    const item: ContactItem = {
      id: `c${Date.now()}${Math.floor(Math.random() * 1000)}`,
      userId: fromWeb ? 'website' : clean(b.userId, 80),
      userName,
      email,
      phone,
      message,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    await writeContacts([item, ...items].slice(0, 3000));
    return NextResponse.json({ success: true, message: 'Thank you! We will get back to you soon.' });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Could not send' }, { status: 500 });
  }
}
