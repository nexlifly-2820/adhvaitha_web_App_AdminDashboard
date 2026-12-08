'use client'
// Admin → Shop Settings → "Website home page": the offer bar and the side-scrolling shop cards
// shown under the hero on adhvaithafoods.in.
import { useEffect, useState } from 'react'

type Tab = { label: string; source: string; value: string; products: string[] }
type Tile = { label: string; note: string; link: string; image: string }
type Card = { id: string; kind: string; enabled: boolean; title: string; badge: string; theme: string; tabs: Tab[]; tiles: Tile[]; image: string; video: string; link: string; cta: string }
type Rails = { enabled: boolean; heading: string; subheading: string; offerBar: { enabled: boolean; text: string; endsAt: string; link: string }; cards: Card[]; showcase: { enabled: boolean; title: string; tabs: Tab[] } }

const KIND_LABEL: Record<string, string> = { categories: 'Category tiles', products: 'Product list with tabs', feature: 'Big photo / video', gifts: 'Gift store tiles' }
const SOURCES = [
  ['bestsellers', 'Best Sellers (same as the app)'],
  ['fresh', 'Fresh Picks (same as the app)'],
  ['loved', 'Most Loved (same as the app)'],
  ['specials', 'Ambhujakshi Specials (same as the app)'],
  ['pairing', 'Art of Pairing (same as the app)'],
  ['combo', "Amma's Combo Box jars (same as the app)"],
  ['deals', 'Biggest savings (automatic)'],
  ['under', 'Under a price (type the price)'],
  ['category', 'A category (type its name)'],
  ['manual', 'Products I choose (one per line)'],
]
const THEMES = ['maroon', 'orange', 'green', 'gold', 'cream']
const inp = 'mt-1 w-full border rounded-lg p-2 text-sm font-normal'

// datetime-local wants "YYYY-MM-DDTHH:mm" in local time
const toLocal = (iso: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

async function uploadFile(file: File): Promise<string> {
  const r = await fetch('/api/upload/r2/presign', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, contentType: file.type || 'application/octet-stream', folder: 'website_home' }),
  }).then((x) => x.json())
  if (!r?.uploadUrl) throw new Error(r?.error || 'Upload failed')
  const put = await fetch(r.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file })
  if (!put.ok) throw new Error('Upload failed')
  return r.publicUrl
}

function MediaField({ label, value, accept, onChange }: { label: string; value: string; accept: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <label className="block text-sm font-semibold">{label}
      <div className="mt-1 flex flex-wrap gap-2 items-center">
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or /images/…" className="flex-1 min-w-[180px] border rounded-lg p-2 text-sm font-normal" />
        <span className="relative inline-flex items-center rounded-lg border px-3 py-2 text-sm font-semibold cursor-pointer hover:bg-slate-50">
          {busy ? 'Uploading…' : 'Upload'}
          <input type="file" accept={accept} className="absolute inset-0 opacity-0 cursor-pointer" disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = ''
              if (!f) return
              setBusy(true); setErr('')
              try { onChange(await uploadFile(f)) } catch (x: any) { setErr(x?.message || 'Upload failed') }
              setBusy(false)
            }} />
        </span>
        {value && <button type="button" onClick={() => onChange('')} className="text-xs text-red-600">Remove</button>}
      </div>
      {err && <span className="text-xs text-red-600 font-normal">{err}</span>}
    </label>
  )
}

export default function HomeRailsEditor() {
  const [d, setD] = useState<Rails | null>(null)
  const [defaults, setDefaults] = useState<Rails | null>(null)
  const [open, setOpen] = useState<number>(-1)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/admin/home-rails', { cache: 'no-store' }).then((r) => r.json())
      .then((j) => { if (j?.success) { setD(j.data); setDefaults(j.defaults) } else setMsg(j?.error || 'Could not load') })
      .catch(() => setMsg('Could not load. Check your internet.'))
  }, [])

  if (!d) return <div className="bg-white rounded-xl border p-4 sm:p-6 text-sm text-slate-500">{msg || 'Loading website home page…'}</div>

  const set = (patch: Partial<Rails>) => setD({ ...d, ...patch })
  const sc = d.showcase || { enabled: true, title: '', tabs: [] }
  const setSc = (patch: Partial<Rails['showcase']>) => set({ showcase: { ...sc, ...patch } })
  const setCard = (i: number, patch: Partial<Card>) => set({ cards: d.cards.map((c, k) => (k === i ? { ...c, ...patch } : c)) })
  const move = (i: number, dir: number) => {
    const j = i + dir
    if (j < 0 || j >= d.cards.length) return
    const cards = [...d.cards];[cards[i], cards[j]] = [cards[j], cards[i]]
    set({ cards }); setOpen(j)
  }
  const addCard = (kind: string) => {
    const c: Card = { id: `c${Date.now().toString(36)}`, kind, enabled: true, title: KIND_LABEL[kind], badge: '', theme: 'cream', tabs: kind === 'products' ? [{ label: 'Top picks', source: 'deals', value: '', products: [] }] : [], tiles: [], image: '', video: '', link: '/products', cta: 'Shop now' }
    set({ cards: [...d.cards, c] }); setOpen(d.cards.length)
  }

  const save = async () => {
    setSaving(true); setMsg('')
    try {
      const j = await fetch('/api/admin/home-rails', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }).then((r) => r.json())
      if (j.success) { setD(j.data); setMsg('Saved. The website shows it within a minute.') } else setMsg(j.error || 'Could not save')
    } catch { setMsg('Could not save. Check your internet.') }
    setSaving(false)
  }

  return (
    <div className="bg-white rounded-xl border p-4 sm:p-6 space-y-4">
      <div>
        <h3 className="font-semibold">🏠 Website home page — shop cards</h3>
        <p className="text-sm text-slate-500">The row of side-scrolling cards under the big banner on adhvaithafoods.in (categories, deals, specials, a photo or video, gift store). Prices, photos and stock come from your Shop catalogue automatically.</p>
      </div>

      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="h-4 w-4" checked={d.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
        <b className="text-sm">Show the shop cards on the home page</b>
      </label>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold">Heading<input value={d.heading} maxLength={60} onChange={(e) => set({ heading: e.target.value })} className={inp} /></label>
        <label className="text-sm font-semibold">Line under it<input value={d.subheading} maxLength={120} onChange={(e) => set({ subheading: e.target.value })} className={inp} /></label>
      </div>

      <div className="rounded-lg border p-3 space-y-3">
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" className="h-4 w-4" checked={d.offerBar.enabled} onChange={(e) => set({ offerBar: { ...d.offerBar, enabled: e.target.checked } })} />
          <b className="text-sm">⏳ Offer bar with countdown</b>
        </label>
        <div className="grid sm:grid-cols-3 gap-3">
          <label className="text-sm font-semibold sm:col-span-1">Text<input value={d.offerBar.text} maxLength={80} onChange={(e) => set({ offerBar: { ...d.offerBar, text: e.target.value } })} placeholder="Festive sale — 20% off pickles" className={inp} /></label>
          <label className="text-sm font-semibold">Ends on<input type="datetime-local" value={toLocal(d.offerBar.endsAt)} onChange={(e) => set({ offerBar: { ...d.offerBar, endsAt: e.target.value ? new Date(e.target.value).toISOString() : '' } })} className={inp} /></label>
          <label className="text-sm font-semibold">Opens (link)<input value={d.offerBar.link} onChange={(e) => set({ offerBar: { ...d.offerBar, link: e.target.value } })} placeholder="/offers" className={inp} /></label>
        </div>
        <p className="text-xs text-slate-500">The bar hides itself when the time is over. Leave “Ends on” empty for a bar without a timer.</p>
      </div>

      <div className="space-y-2">
        {d.cards.map((c, i) => (
          <div key={c.id} className={`rounded-lg border ${c.enabled ? '' : 'opacity-60'}`}>
            <div className="flex flex-wrap items-center gap-2 p-3">
              <input type="checkbox" className="h-4 w-4" checked={c.enabled} onChange={(e) => setCard(i, { enabled: e.target.checked })} title="Show this card" />
              <button type="button" onClick={() => setOpen(open === i ? -1 : i)} className="flex-1 text-left min-w-[150px]">
                <b className="text-sm">{c.title || '(no title)'}</b> <span className="text-xs text-slate-500">· {KIND_LABEL[c.kind]}</span>
              </button>
              <button type="button" onClick={() => move(i, -1)} className="px-2 py-1 border rounded text-xs" aria-label="Move up">↑</button>
              <button type="button" onClick={() => move(i, 1)} className="px-2 py-1 border rounded text-xs" aria-label="Move down">↓</button>
              <button type="button" onClick={() => { if (confirm(`Remove “${c.title}”?`)) { set({ cards: d.cards.filter((_, k) => k !== i) }); setOpen(-1) } }} className="px-2 py-1 border rounded text-xs text-red-600">Remove</button>
            </div>
            {open === i && (
              <div className="border-t p-3 space-y-3">
                <div className="grid sm:grid-cols-3 gap-3">
                  <label className="text-sm font-semibold">Title<input value={c.title} maxLength={60} onChange={(e) => setCard(i, { title: e.target.value })} className={inp} /></label>
                  <label className="text-sm font-semibold">Small label<input value={c.badge} maxLength={40} onChange={(e) => setCard(i, { badge: e.target.value })} className={inp} /></label>
                  <label className="text-sm font-semibold">Colour
                    <select value={c.theme} onChange={(e) => setCard(i, { theme: e.target.value })} className={inp}>{THEMES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
                  </label>
                </div>

                {c.kind !== 'feature' && (
                  <div className="space-y-1">
                    <MediaField label="Banner picture on top of the card (optional — wide, about 5 : 1, e.g. 1500 × 300)" value={c.image} accept="image/*" onChange={(v) => setCard(i, { image: v })} />
                    <p className="text-xs text-slate-500">With a banner, the picture replaces the coloured title strip (put the title inside the picture).</p>
                  </div>
                )}

                {c.kind === 'products' && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">Up to 4 tabs. Each tab shows 4 products with photo, price, MRP and an ADD button.</p>
                    {c.tabs.map((t, ti) => (
                      <div key={ti} className="rounded border p-2 grid sm:grid-cols-[1fr_1.4fr_1fr_auto] gap-2 items-start">
                        <input value={t.label} maxLength={24} placeholder="Tab name" onChange={(e) => setCard(i, { tabs: c.tabs.map((x, k) => (k === ti ? { ...x, label: e.target.value } : x)) })} className="border rounded p-2 text-sm" />
                        <select value={t.source} onChange={(e) => setCard(i, { tabs: c.tabs.map((x, k) => (k === ti ? { ...x, source: e.target.value } : x)) })} className="border rounded p-2 text-sm">
                          {SOURCES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                        {t.source === 'manual' ? (
                          <textarea rows={3} value={t.products.join('\n')} placeholder={'Gongura Pickle\nKandi Podi'} onChange={(e) => setCard(i, { tabs: c.tabs.map((x, k) => (k === ti ? { ...x, products: e.target.value.split('\n') } : x)) })} className="border rounded p-2 text-sm" />
                        ) : (t.source === 'under' || t.source === 'category') ? (
                          <input value={t.value} placeholder={t.source === 'under' ? '199' : 'Pickles / Powders / Snacks / Sweets'} onChange={(e) => setCard(i, { tabs: c.tabs.map((x, k) => (k === ti ? { ...x, value: e.target.value } : x)) })} className="border rounded p-2 text-sm" />
                        ) : <span className="text-xs text-slate-400 p-2">automatic</span>}
                        <button type="button" onClick={() => setCard(i, { tabs: c.tabs.filter((_, k) => k !== ti) })} className="text-xs text-red-600 p-2">×</button>
                      </div>
                    ))}
                    {c.tabs.length < 4 && <button type="button" onClick={() => setCard(i, { tabs: [...c.tabs, { label: 'New tab', source: 'deals', value: '', products: [] }] })} className="text-sm font-semibold text-orange-600">+ Add tab</button>}
                  </div>
                )}

                {c.kind === 'feature' && (
                  <div className="space-y-3">
                    <MediaField label="Video (optional — plays silently on loop, shown instead of the photo)" value={c.video} accept="video/mp4,video/webm" onChange={(v) => setCard(i, { video: v })} />
                    <MediaField label="Photo (also used as the video’s cover)" value={c.image} accept="image/*" onChange={(v) => setCard(i, { image: v })} />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <label className="text-sm font-semibold">Button text<input value={c.cta} maxLength={24} onChange={(e) => setCard(i, { cta: e.target.value })} className={inp} /></label>
                      <label className="text-sm font-semibold">Opens (link)<input value={c.link} onChange={(e) => setCard(i, { link: e.target.value })} placeholder="/products/gongura-pickle" className={inp} /></label>
                    </div>
                    <p className="text-xs text-slate-500">Tip: keep videos short (5–15 s) and under 8 MB so the page stays fast.</p>
                  </div>
                )}

                {(c.kind === 'categories' || c.kind === 'gifts') && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">Leave empty to fill automatically ({c.kind === 'categories' ? 'your catalogue categories with their best saving' : 'Combo Box, Art of Pairing, Offers, All products'}). Or add your own tiles:</p>
                    {c.tiles.map((t, ti) => (
                      <div key={ti} className="rounded border p-2 space-y-2">
                        <div className="grid sm:grid-cols-3 gap-2">
                          <input value={t.label} maxLength={30} placeholder="Tile name" onChange={(e) => setCard(i, { tiles: c.tiles.map((x, k) => (k === ti ? { ...x, label: e.target.value } : x)) })} className="border rounded p-2 text-sm" />
                          <input value={t.note} maxLength={30} placeholder="Label e.g. Upto 20% off" onChange={(e) => setCard(i, { tiles: c.tiles.map((x, k) => (k === ti ? { ...x, note: e.target.value } : x)) })} className="border rounded p-2 text-sm" />
                          <input value={t.link} placeholder="/products?category=Prepared Foods" onChange={(e) => setCard(i, { tiles: c.tiles.map((x, k) => (k === ti ? { ...x, link: e.target.value } : x)) })} className="border rounded p-2 text-sm" />
                        </div>
                        <MediaField label="Photo" value={t.image} accept="image/*" onChange={(v) => setCard(i, { tiles: c.tiles.map((x, k) => (k === ti ? { ...x, image: v } : x)) })} />
                        <button type="button" onClick={() => setCard(i, { tiles: c.tiles.filter((_, k) => k !== ti) })} className="text-xs text-red-600">Remove tile</button>
                      </div>
                    ))}
                    {c.tiles.length < 8 && <button type="button" onClick={() => setCard(i, { tiles: [...c.tiles, { label: '', note: '', link: '/products', image: '' }] })} className="text-sm font-semibold text-orange-600">+ Add tile</button>}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="text-slate-500 self-center">Add a card:</span>
        {Object.entries(KIND_LABEL).map(([k, l]) => <button key={k} type="button" onClick={() => addCard(k)} className="px-3 py-1.5 border rounded-lg hover:bg-slate-50">+ {l}</button>)}
      </div>


      <div className="rounded-lg border p-3 space-y-3">
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" className="h-4 w-4" checked={sc.enabled} onChange={(e) => setSc({ enabled: e.target.checked })} />
          <b className="text-sm">🛍️ Big product section (after the cards) — tabs with large product photos</b>
        </label>
        <label className="block text-sm font-semibold">Title<input value={sc.title} maxLength={60} onChange={(e) => setSc({ title: e.target.value })} placeholder="Big Winter Sale" className={inp} /></label>
        <p className="text-xs text-slate-500">Up to 10 tabs; each shows up to 12 products. The tab’s round picture is its first product.</p>
        {sc.tabs.map((t, ti) => (
          <div key={ti} className="rounded border p-2 grid sm:grid-cols-[1fr_1.4fr_1fr_auto] gap-2 items-start">
            <input value={t.label} maxLength={24} placeholder="Tab name" onChange={(e) => setSc({ tabs: sc.tabs.map((x, k) => (k === ti ? { ...x, label: e.target.value } : x)) })} className="border rounded p-2 text-sm" />
            <select value={t.source} onChange={(e) => setSc({ tabs: sc.tabs.map((x, k) => (k === ti ? { ...x, source: e.target.value } : x)) })} className="border rounded p-2 text-sm">
              {SOURCES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            {t.source === 'manual' ? (
              <textarea rows={3} value={t.products.join('\n')} placeholder={'Gongura Pickle\nKandi Podi'} onChange={(e) => setSc({ tabs: sc.tabs.map((x, k) => (k === ti ? { ...x, products: e.target.value.split('\n') } : x)) })} className="border rounded p-2 text-sm" />
            ) : (t.source === 'under' || t.source === 'category') ? (
              <input value={t.value} placeholder={t.source === 'under' ? '199' : 'Pickles / Powders / Snacks / Sweets'} onChange={(e) => setSc({ tabs: sc.tabs.map((x, k) => (k === ti ? { ...x, value: e.target.value } : x)) })} className="border rounded p-2 text-sm" />
            ) : <span className="text-xs text-slate-400 p-2">automatic</span>}
            <div className="flex gap-1">
              <button type="button" onClick={() => { if (ti > 0) { const tabs = [...sc.tabs];[tabs[ti - 1], tabs[ti]] = [tabs[ti], tabs[ti - 1]]; setSc({ tabs }) } }} className="text-xs border rounded px-2 py-1">↑</button>
              <button type="button" onClick={() => setSc({ tabs: sc.tabs.filter((_, k) => k !== ti) })} className="text-xs text-red-600 px-2 py-1">×</button>
            </div>
          </div>
        ))}
        {sc.tabs.length < 10 && <button type="button" onClick={() => setSc({ tabs: [...sc.tabs, { label: 'New tab', source: 'deals', value: '', products: [] }] })} className="text-sm font-semibold text-orange-600">+ Add tab</button>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-lg bg-orange-500 text-white font-semibold hover:bg-orange-600 disabled:opacity-50">{saving ? 'Saving…' : 'Save home page'}</button>
        {defaults && <button type="button" onClick={() => { if (confirm('Go back to the starting layout? (not saved until you press Save)')) setD(defaults) }} className="px-4 py-2.5 rounded-lg border text-sm">Reset to starting layout</button>}
        {msg && <span className="text-sm text-slate-600">{msg}</span>}
      </div>
    </div>
  )
}
