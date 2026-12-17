import { otpHash, otpKey, readOtps, writeOtps } from '@/lib/otpStore'
import { BIGROCK_API_URL } from '@/lib/api-client'

/** Checks an email login code (same rules as /api/auth/otp/verify). Returns an error message, or null when correct. */
export async function checkEmailOtp(emailIn: string, codeIn: string): Promise<string | null> {
  const email = emailIn.trim().toLowerCase()
  const code = codeIn.replace(/\D/g, '')
  if (!email || code.length !== 6) return 'Enter the 6-digit code from your email.'
  if (process.env.TEST_LOGIN_EMAIL && email === process.env.TEST_LOGIN_EMAIL.trim().toLowerCase() && process.env.TEST_LOGIN_CODE) {
    return code === process.env.TEST_LOGIN_CODE ? null : 'Wrong code, please try again.'
  }
  const all = await readOtps()
  const k = await otpKey(email)
  const rec = all[k] || { h: '', exp: Date.now() + 60_000, tries: 0, sent: [] }
  if (rec.exp < Date.now()) return 'This code has expired. Tap "Resend" for a new one.'
  if (rec.tries >= 5) return 'Too many wrong tries. Tap "Resend" for a new code.'
  let good = false
  if (rec.h) {
    good = (await otpHash(email, code)) === rec.h
  } else {
    try {
      const r = await fetch(`${BIGROCK_API_URL}/verify_email_otp.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Accept': 'application/json, text/plain, */*' },
        body: JSON.stringify({ email, otp: code }),
        cache: 'no-store',
      })
      const j: any = await r.json().catch(() => ({}))
      good = j?.success === true || j?.verified === true
    } catch {
      return 'Could not check the code. Please try again.'
    }
  }
  if (!good) {
    rec.tries += 1
    all[k] = rec
    await writeOtps(all)
    return 'Wrong code, please try again.'
  }
  rec.exp = 0
  all[k] = rec
  await writeOtps(all)
  return null
}
