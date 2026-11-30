'use client'

import { useEffect, useState } from 'react'

type S = {
  minDays: number
  maxDays: number
  blockedPincodes: string[]
  codBlockedPincodes: string[]
  deliveryNote: string
  giftEnabled: boolean
  orderEmails: boolean
  popularSearches: string[]
}

export default function ShopSettingsPage() {
  const [s, setS] = useState<S | null>(null)
  const [blocked, setBlocked] = useState('')
  const [codBlocked, setCodBlocked] = useState('')
  const [searches, setSearches] = useState('')
  const [emailReady, setEmailReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    fetch('/api/admin/shop-settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (!j?.success) { setErr(j?.error || 'Could not load'); return }
        setS(j.data)
        setBlocked((j.data.blockedPincodes || []).join(', '))
        setCodBlocked((j.data.codBlockedPincodes || []).join(', '))
        setSearches((j.data.popularSearches || []).join('\n'))
        setEmailReady(Boolean(j.emailReady))
      })
      .catch(() => setErr('Could not load. Check your internet.'))
  }, [])

  const save = async () => {
    if (!s) return
    setSaving(true); setMsg('')
    try {
      const r = await fetch('/api/admin/shop-settings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...s, blockedPincodes: blocked, codBlockedPincodes: codBlocked, popularSearches: searches }),
      })
      const j = await r.json()
      if (j.success) {
        setS(j.data)
        setBlocked((j.data.blockedPincodes || []).join(', '))
        setCodBlocked((j.data.codBlockedPincodes || []).join(', '))
        setSearches((j.data.popularSearches || []).join('\n'))
        setMsg('Saved. The app picks it up within a minute.')
      } else setMsg(j.error || 'Could not save')
    } catch { setMsg('Could not save. Check your internet.') }
    setSaving(false)
  }

  if (err) return <div className="p-6 text-red-600">{err}</div>
  if (!s) return <div className="p-6">Loading…</div>

  const set = (patch: Partial<S>) => setS({ ...s, ...patch })

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Shop Settings</h2>
        <p className="text-slate-500 mt-1 text-sm">Delivery check on the product page, gift option at checkout, order e-mails and the popular searches in the app.</p>
      </div>

      <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-4">
        <h3 className="font-semibold">🚚 Delivery check</h3>
        <p className="text-sm text-slate-500">Customers type their pincode on a product page and see “Delivers by …”. When Shiprocket is connected (and <code>SHIPROCKET_PICKUP_PINCODE</code> is set in Vercel) the courier’s real days are used; otherwise these days.</p>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <label className="text-sm font-semibold">Fastest (days)
            <input type="number" min={1} max={30} value={s.minDays} onChange={(e) => set({ minDays: Number(e.target.value) })} className="mt-1 w-full border rounded-lg p-2" />
          </label>
          <label className="text-sm font-semibold">Slowest (days)
            <input type="number" min={1} max={45} value={s.maxDays} onChange={(e) => set({ maxDays: Number(e.target.value) })} className="mt-1 w-full border rounded-lg p-2" />
          </label>
        </div>
        <label className="block text-sm font-semibold">Pincodes we don’t deliver to
          <textarea value={blocked} onChange={(e) => setBlocked(e.target.value)} rows={2} placeholder="e.g. 744101, 194101   (3 digits like 744 = all pincodes starting with 744)" className="mt-1 w-full border rounded-lg p-2 text-sm font-normal" />
        </label>
        <label className="block text-sm font-semibold">Pincodes without Cash on Delivery
          <textarea value={codBlocked} onChange={(e) => setCodBlocked(e.target.value)} rows={2} placeholder="e.g. 500001, 600" className="mt-1 w-full border rounded-lg p-2 text-sm font-normal" />
        </label>
        <label className="block text-sm font-semibold">Note under the delivery date (optional)
          <input value={s.deliveryNote} onChange={(e) => set({ deliveryNote: e.target.value })} maxLength={160} placeholder="e.g. Orders before 2 pm are cooked the same day" className="mt-1 w-full border rounded-lg p-2 text-sm font-normal" />
        </label>
      </div>

      <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-3">
        <h3 className="font-semibold">🎁 Gift option</h3>
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={s.giftEnabled} onChange={(e) => set({ giftEnabled: e.target.checked })} />
          <span><b>Show “Send as a gift” at checkout</b><br /><span className="text-sm text-slate-500">The customer adds a message and can hide prices. You see 🎁 and the message on the order — print it as a card and leave the bill out of the box.</span></span>
        </label>
      </div>

      <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-3">
        <h3 className="font-semibold">✉️ Order e-mails</h3>
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={s.orderEmails} onChange={(e) => set({ orderEmails: e.target.checked })} />
          <span><b>E-mail customers when the order is placed, shipped, out for delivery, delivered or cancelled</b></span>
        </label>
        <p className={`text-sm ${emailReady ? 'text-green-700' : 'text-amber-700'}`}>
          {emailReady
            ? '✓ E-mail is connected.'
            : 'Not connected yet: create a free Resend account, verify adhvaithafoods.in, then add RESEND_API_KEY and MAIL_FROM (e.g. AmbhuJakshi <orders@adhvaithafoods.in>) in Vercel → Environment Variables and redeploy.'}
        </p>
      </div>

      <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-3">
        <h3 className="font-semibold">🔎 Popular searches</h3>
        <p className="text-sm text-slate-500">Shown as tap-to-search chips on the app’s search screen. One per line (up to 12).</p>
        <textarea value={searches} onChange={(e) => setSearches(e.target.value)} rows={6} className="w-full border rounded-lg p-2 text-sm" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-lg bg-orange-500 text-white font-semibold hover:bg-orange-600 disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>
        {msg && <span className="text-sm text-slate-600">{msg}</span>}
      </div>
    </div>
  )
}
