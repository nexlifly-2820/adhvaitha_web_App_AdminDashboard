import crypto from 'crypto'
import { readDoc, writeDoc } from '@/lib/reviewInbox'

// "Login with WhatsApp": the app shows a code, the customer sends it to our WhatsApp number,
// the webhook marks the session verified with the sender's number, the app then collects its token.
// Kept in doc "wa_logins". Codes live 10 minutes and are used once.

export type LoginMode = 'wa_verify' | 'wa_otp'
export interface WaSession {
  id: string
  secret: string      // only the device that started the session knows this
  code: string        // 6 digits the customer sends
  name: string
  exp: number
  phone?: string      // set by the webhook
  done?: boolean      // token already handed out
  mode: LoginMode
  otpHash?: string    // wa_otp mode: hash of the code we sent
  tries?: number
}

export const TTL = 10 * 60_000
const hash = (s: string) => crypto.createHash('sha256').update(s).digest('hex')
export const otpHash = (phone: string, code: string) => hash(`wa-otp:${phone}:${code}:${process.env.AUTH_SECRET || process.env.FIREBASE_SERVICE_ACCOUNT || ''}`)

export async function readSessions(): Promise<WaSession[]> {
  const d = await readDoc('wa_logins')
  return Array.isArray(d?.items) ? d.items : []
}
export async function writeSessions(items: WaSession[]) {
  const now = Date.now()
  const keep = items.filter((s) => s.exp > now - 60_000).slice(-500)
  await writeDoc('wa_logins', { version: 1, items: keep })
}

export function newCode(taken: Set<string>) {
  for (let i = 0; i < 20; i++) {
    const c = String(crypto.randomInt(100000, 1000000))
    if (!taken.has(c)) return c
  }
  return String(crypto.randomInt(100000, 1000000))
}
export const newId = () => crypto.randomBytes(12).toString('hex')
export const newSecret = () => crypto.randomBytes(24).toString('hex')

export async function readMode(): Promise<LoginMode> {
  const d = await readDoc('login_method')
  return d?.mode === 'wa_otp' ? 'wa_otp' : 'wa_verify'
}
