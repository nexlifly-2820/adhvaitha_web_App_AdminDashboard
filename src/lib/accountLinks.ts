import { readDoc, writeDoc } from '@/lib/reviewInbox'
import { hmac } from '@/lib/authToken'

// Links an older email account to a WhatsApp (phone) account, so both logins open the same account.
// Doc "account_links": byEmail[hash(email)] = phone uid, byUid[phone uid] = email
interface Links { byEmail: Record<string, string>; byUid: Record<string, string> }

const key = async (email: string) => (await hmac('link:' + email.trim().toLowerCase())).slice(0, 24)

async function read(): Promise<Links> {
  const d = await readDoc('account_links')
  return {
    byEmail: d && typeof d.byEmail === 'object' && d.byEmail ? d.byEmail : {},
    byUid: d && typeof d.byUid === 'object' && d.byUid ? d.byUid : {},
  }
}

export async function linkedUidForEmail(email: string): Promise<string | null> {
  if (!email) return null
  try { return (await read()).byEmail[await key(email)] || null } catch { return null }
}

export async function linkedEmailForUid(uid: string): Promise<string> {
  try { return (await read()).byUid[uid] || '' } catch { return '' }
}

export async function saveLink(email: string, uid: string) {
  const l = await read()
  const e = email.trim().toLowerCase()
  const old = l.byUid[uid]
  if (old && old !== e) delete l.byEmail[await key(old)]
  l.byEmail[await key(e)] = uid
  l.byUid[uid] = e
  await writeDoc('account_links', { version: 1, ...l, updatedAt: new Date().toISOString() })
}
