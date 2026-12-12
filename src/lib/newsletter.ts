import { readDoc, writeDoc } from '@/lib/reviewInbox';

// Website footer "Subscribe" emails are kept here (doc "newsletter_subscribers").
// The admin sees and exports them in Website → Newsletter subscribers.

export interface Subscriber {
  email: string;
  source: string;
  createdAt: string;
}

export async function readSubscribers(): Promise<Subscriber[]> {
  const d = await readDoc('newsletter_subscribers');
  return Array.isArray(d?.items) ? d.items : [];
}

export async function writeSubscribers(items: Subscriber[]) {
  await writeDoc('newsletter_subscribers', { version: 1, items });
}
