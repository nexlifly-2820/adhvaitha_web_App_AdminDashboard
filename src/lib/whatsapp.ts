// WhatsApp Cloud API helpers. All secrets come from Vercel environment variables only:
//   WA_ACCESS_TOKEN      – permanent system-user token (ambhujakshi-server)
//   WA_PHONE_NUMBER_ID   – 1520742807795344
//   WA_APP_SECRET        – App secret of the "Ambhujakshi" Meta app (checks webhook signatures)
//   WA_VERIFY_TOKEN      – any word you choose; typed the same in Meta > Configure webhooks
//   WA_BUSINESS_NUMBER   – optional, defaults to 919014784900
//   WA_OTP_TEMPLATE      – optional, defaults to ambhujakshi_otp (used only in "WhatsApp OTP" mode)
import crypto from 'crypto'

const GRAPH = 'https://graph.facebook.com/v21.0'

export const waEnv = () => ({
  token: (process.env.WA_ACCESS_TOKEN || '').trim(),
  phoneId: (process.env.WA_PHONE_NUMBER_ID || '').trim(),
  appSecret: (process.env.WA_APP_SECRET || '').trim(),
  verifyToken: (process.env.WA_VERIFY_TOKEN || '').trim(),
  number: (process.env.WA_BUSINESS_NUMBER || '919014784900').replace(/\D/g, ''),
  otpTemplate: (process.env.WA_OTP_TEMPLATE || 'ambhujakshi_otp').trim(),
})

/** True when the webhook body really came from Meta (X-Hub-Signature-256). */
export function validSignature(rawBody: string, header: string | null): boolean {
  const { appSecret } = waEnv()
  if (!appSecret || !header?.startsWith('sha256=')) return false
  const want = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex')
  const a = Buffer.from(want), b = Buffer.from(header)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

async function send(body: Record<string, any>) {
  const { token, phoneId } = waEnv()
  if (!token || !phoneId) throw new Error('WhatsApp is not set up on the server (WA_ACCESS_TOKEN / WA_PHONE_NUMBER_ID).')
  const r = await fetch(`${GRAPH}/${phoneId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
    cache: 'no-store',
  })
  const j: any = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j?.error?.message || `WhatsApp send failed (${r.status})`)
  return j
}

/** Free-form reply – allowed only inside the 24h window after the customer messaged us. */
export const sendText = (to: string, text: string) =>
  send({ to: to.replace(/\D/g, ''), type: 'text', text: { body: text.slice(0, 1000) } })

/** Authentication template with copy-code button (needs an APPROVED template). */
export const sendOtpTemplate = (to: string, code: string) =>
  send({
    to: to.replace(/\D/g, ''),
    type: 'template',
    template: {
      name: waEnv().otpTemplate,
      language: { code: 'en' },
      components: [
        { type: 'body', parameters: [{ type: 'text', text: code }] },
        { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] },
      ],
    },
  })
