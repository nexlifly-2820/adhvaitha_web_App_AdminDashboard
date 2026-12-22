'use client'

import { useEffect, useState } from 'react'
import HomeRailsEditor from './HomeRailsEditor'

type S = {
  minDays: number
  maxDays: number
  blockedPincodes: string[]
  codBlockedPincodes: string[]
  deliveryNote: string
  giftEnabled: boolean
  orderEmails: boolean
  popularSearches: string[]
  fssai: string
  waOrderMessages: { placed: boolean; shipped: boolean; out_for_delivery: boolean; delivered: boolean; rejected: boolean; alert: boolean }
  waAlertNumbers: string[]
}

export default function ShopSettingsPage() {
  const [s, setS] = useState<S | null>(null)
  const [blocked, setBlocked] = useState('')
  const [codBlocked, setCodBlocked] = useState('')
  const [searches, setSearches] = useState('')
  const [alertNums, setAlertNums] = useState('')
  const [waReady, setWaReady] = useState(false)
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
        setWaReady(Boolean(j.waReady))
        setAlertNums((j.data.waAlertNumbers || []).join('\n'))
      })
      .catch(() => setErr('Could not load. Check your internet.'))
  }, [])

  const save = async () => {
    if (!s) return
    setSaving(true); setMsg('')
    try {
      const r = await fetch('/api/admin/shop-settings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...s, blockedPincodes: blocked, codBlockedPincodes: codBlocked, popularSearches: searches, waAlertNumbers: alertNums }),
      })
      const j = await r.json()
      if (j.success) {
        setS(j.data)
        setBlocked((j.data.blockedPincodes || []).join(', '))
        setCodBlocked((j.data.codBlockedPincodes || []).join(', '))
        setSearches((j.data.popularSearches || []).join('\n'))
        setAlertNums((j.data.waAlertNumbers || []).join('\n'))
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

      <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-4">
        <h3 className="font-semibold">WhatsApp order messages</h3>
        <p className="text-sm text-slate-500">Sent automatically for website and app orders, using the templates approved in WhatsApp Manager. A message is only sent after its template shows “Active”.</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {([
            ['placed', 'Order placed (order_placed)'],
            ['shipped', 'Shipped, with Track order (order_shipped)'],
            ['out_for_delivery', 'Out for delivery (order_out_for_delivery)'],
            ['delivered', 'Delivered (order_delivered)'],
            ['rejected', 'Cancelled + refund (order_cancelled)'],
            ['alert', 'New order alert to the numbers below (new_order_alert)'],
          ] as const).map(([k, label]) => (
            <label key={k} className="flex items-start gap-2 text-sm cursor-pointer">
              <input type="checkbox" className="mt-0.5 h-4 w-4" checked={s.waOrderMessages?.[k] !== false}
                onChange={(e) => set({ waOrderMessages: { ...(s.waOrderMessages || {} as any), [k]: e.target.checked } })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <label className="block text-sm font-semibold">New order alert numbers
          <span className="block font-normal text-slate-500">One number per line with country code, e.g. 919876543210 (up to 10). Not the business WhatsApp number itself.</span>
          <textarea value={alertNums} onChange={(e) => setAlertNums(e.target.value)} rows={4} placeholder={'919876543210\n919812345678'} className="mt-1 w-full border rounded-lg p-2 text-sm font-normal" />
        </label>
        <p className={`text-sm ${waReady ? 'text-green-700' : 'text-amber-700'}`}>
          {waReady ? 'WhatsApp is connected.' : 'Not connected: WA_ACCESS_TOKEN and WA_PHONE_NUMBER_ID are missing in Vercel.'}
        </p>
      </div>

      <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-3">
        <h3 className="font-semibold">🛡️ FSSAI licence</h3>
        <p className="text-sm text-slate-500">Shown in the website footer and on every product page. Leave empty to hide.</p>
        <input value={s.fssai || ''} onChange={(e) => set({ fssai: e.target.value.replace(/[^0-9A-Za-z ]/g, '').slice(0, 20) })} placeholder="14-digit FSSAI licence number" className="w-full max-w-sm border rounded-lg p-2 text-sm tracking-wider" />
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

      <HomeRailsEditor />

      <StockAlerts />
    </div>
  )
}

type Alert = { id: string; email: string; product: string; size: string; createdAt: string }

// "Notify me when back in stock" requests from the website
function StockAlerts() {
  const [items, setItems] = useState<Alert[] | null>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState('')
  const load = () =>
    fetch('/api/admin/stock-alerts', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => { setItems(j?.success ? j.items : []); setReady(Boolean(j?.emailReady)) })
      .catch(() => setItems([]))
  useEffect(() => { load() }, [])
  const groups = new Map<string, Alert[]>()
  for (const a of items || []) {
    const k = `${a.product}|||${a.size}`
    groups.set(k, [...(groups.get(k) || []), a])
  }
  const notify = async (product: string, size: string) => {
    setBusy(`${product}|||${size}`); setNote('')
    const r = await fetch('/api/admin/stock-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product, size }) }).then((x) => x.json()).catch(() => null)
    setBusy('')
    setNote(r?.success ? (r.emailReady ? `Emailed ${r.sent} of ${r.total} customers.` : 'Marked as done (e-mail is not connected — contact them yourself).') : r?.error || 'Could not send')
    load()
  }
  const remove = async (id: string) => {
    await fetch('/api/admin/stock-alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action: 'delete' }) })
    load()
  }
  return (
    <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-3">
      <h3 className="font-semibold">🔔 Back-in-stock requests</h3>
      <p className="text-sm text-slate-500">Customers who tapped “Notify me” on a sold-out size. When it’s back, turn the size on in Products and press <b>Email them</b>{ready ? '' : ' (e-mail isn’t connected yet, so this only marks them done — copy the emails and contact them)'}.</p>
      {note && <p className="text-sm text-green-700">{note}</p>}
      {items === null ? <p className="text-sm text-slate-500">Loading…</p> : !items.length ? <p className="text-sm text-slate-500">No one is waiting right now.</p> : (
        <div className="space-y-3">
          {[...groups.entries()].map(([k, list]) => {
            const [product, size] = k.split('|||')
            return (
              <div key={k} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><b>{product}</b>{size ? <span className="text-slate-500"> · {size}</span> : null} <span className="ml-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700">{list.length} waiting</span></div>
                  <button onClick={() => notify(product, size)} disabled={busy === k} className="rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">{busy === k ? 'Sending…' : ready ? 'Email them' : 'Mark as told'}</button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {list.map((a) => (
                    <span key={a.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                      {a.email}
                      <button onClick={() => remove(a.id)} className="text-slate-400 hover:text-red-600" aria-label={`Remove ${a.email}`}>×</button>
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
