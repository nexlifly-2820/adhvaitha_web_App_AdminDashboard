// "Notify me when back in stock" requests from the website (doc "stock_alerts").
import { readDoc, writeDoc } from '@/lib/reviewInbox'

export type StockAlert = { id: string; email: string; product: string; size: string; createdAt: string; notifiedAt?: string }

export async function readAlerts(): Promise<StockAlert[]> {
  const d = await readDoc('stock_alerts').catch(() => null)
  return Array.isArray(d?.items) ? d.items : []
}
export async function writeAlerts(items: StockAlert[]) {
  await writeDoc('stock_alerts', { version: 1, items: items.slice(0, 3000), updatedAt: new Date().toISOString() })
}
