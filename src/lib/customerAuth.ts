import { hmac, signToken, verifyToken } from '@/lib/authToken'
import { linkedEmailForUid, linkedUidForEmail } from '@/lib/accountLinks'

// Same id the app uses: UserManager.currentUserId for email logins.
export function uidForEmail(email: string) {
  return 'USER-' + email.trim().toLowerCase().replace(/@/g, '_').replace(/\./g, '_')
}

export interface Customer { k: 'cust'; uid: string; email: string; phone?: string; name?: string }

// WhatsApp logins: id from the verified WhatsApp number (digits only, with country code).
export function uidForPhone(phone: string) {
  return 'USER-PH-' + phone.replace(/\D/g, '')
}

export async function issuePhoneToken(phone: string, name: string) {
  return (await phoneLogin(phone, name)).token
}

/** Token + user for a WhatsApp login (includes the email if an older email account was linked). */
export async function phoneLogin(phone: string, name: string) {
  const p = phone.replace(/\D/g, '')
  const uid = uidForPhone(p)
  const email = await linkedEmailForUid(uid)
  const n = name.slice(0, 60)
  return {
    token: await signToken({ k: 'cust', uid, email, phone: p, name: n }, 180),
    user: { id: uid, phone: p, email, name: n },
  }
}

/** Account id for an email login: the linked WhatsApp account if the customer linked one. */
export async function uidForEmailLogin(email: string) {
  return (await linkedUidForEmail(email)) || uidForEmail(email)
}

export async function issueCustomerToken(email: string, name: string) {
  const e = email.trim().toLowerCase()
  const uid = await uidForEmailLogin(e)
  const phone = uid.startsWith('USER-PH-') ? uid.slice(8) : undefined
  return signToken({ k: 'cust', uid, email: e, ...(phone ? { phone } : {}), name: name.slice(0, 60) }, 180)
}

/** The logged-in customer from "Authorization: Bearer <token>", or null. */
export async function readCustomer(request: Request): Promise<Customer | null> {
  const h = request.headers.get('authorization') || ''
  const t = h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : ''
  return verifyToken<Customer>(t, 'cust')
}

/** Private per-customer doc id (cannot be guessed from the email). */
export async function privateDocId(kind: string, uid: string) {
  return `u_${kind}_${(await hmac(`${kind}:${uid}`)).replace(/[^A-Za-z0-9]/g, '').slice(0, 24)}`
}
