'use client'

import { useEffect, useMemo, useState } from 'react'

// Admin → Website & App Content
// Change the words, pictures and on/off switch of every built-in section of the website and the app,
// and replace any product's bowl photo. Empty boxes keep what is live today (shown in grey).

type Field = { key: string; label: string; kind: 'text' | 'long' | 'image' | 'link' | 'tags'; def: string }
type List = { key: string; label: string; itemLabels: string[]; fields: Field[]; defaults: Record<string, string>[] }
type Section = { key: string; group: string; title: string; help: string; toggle: boolean; fields: Field[]; lists: List[] }
type Data = { sections: Record<string, any>; bowls: Record<string, string> }

const slug = (s: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

async function upload(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('folder', 'site_content')
  const r = await fetch('/api/upload/r2', { method: 'POST', body: fd })
  const j = await r.json().catch(() => ({}))
  if (!j?.url) throw new Error(j?.error || 'Upload failed')
  return j.url
}

function ImageBox({ value, placeholder, onChange }: { value: string; placeholder: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false)
  const shown = value || placeholder
  const src = shown && (shown.startsWith('http') ? shown : `https://adhvaithafoods.in${shown}`)
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="h-16 w-16 rounded-lg border bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
        {src ? <img src={src} alt="" className="h-full w-full object-contain" /> : <span className="text-xs text-slate-400">none</span>}
      </div>
      <label className="text-sm px-3 py-2 rounded-lg border bg-white cursor-pointer hover:bg-slate-50">
        {busy ? 'Uploading…' : value ? 'Change picture' : 'Upload new picture'}
        <input type="file" accept="image/*" className="hidden" disabled={busy}
          onChange={async (e) => { const fl = e.target.files?.[0]; if (!fl) return; setBusy(true); try { onChange(await upload(fl)) } catch (er: any) { alert(er.message) } setBusy(false); e.target.value = '' }} />
      </label>
      {value && <button type="button" className="text-sm text-red-600" onClick={() => onChange('')}>Use original</button>}
    </div>
  )
}

function Input({ f, value, placeholder, onChange }: { f: Field; value: string; placeholder: string; onChange: (v: string) => void }) {
  if (f.kind === 'image') return <ImageBox value={value} placeholder={placeholder} onChange={onChange} />
  const cls = 'mt-1 w-full border rounded-lg p-2 text-sm placeholder:text-slate-400'
  return f.kind === 'long'
    ? <textarea rows={3} className={cls} value={value} placeholder={placeholder || 'Keeps the current text'} onChange={(e) => onChange(e.target.value)} />
    : <input className={cls} value={value} placeholder={placeholder || 'Keeps the current text'} onChange={(e) => onChange(e.target.value)} />
}

export default function SiteContentPage() {
  const [schema, setSchema] = useState<Section[]>([])
  const [data, setData] = useState<Data>({ sections: {}, bowls: {} })
  const [products, setProducts] = useState<{ name: string; category: string }[]>([])
  const [open, setOpen] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    fetch('/api/admin/site-content', { cache: 'no-store' }).then((r) => r.json()).then((j) => {
      if (!j?.success) { setErr(j?.error || 'Could not load'); return }
      setSchema(j.schema); setData({ sections: j.data.sections || {}, bowls: j.data.bowls || {} })
    }).catch(() => setErr('Could not load. Check your internet.'))
    fetch('/api/shop/catalog', { cache: 'no-store' }).then((r) => r.json()).then((j) => {
      const m = j?.products ? j : (j?.data || {})
      setProducts((m.products || []).filter((p: any) => p?.name).map((p: any) => ({ name: p.name, category: p.categoryName || p.category || '' })))
    }).catch(() => {})
  }, [])

  const sec = (k: string) => data.sections[k] || {}
  const setSec = (k: string, patch: any) => setData((d) => ({ ...d, sections: { ...d.sections, [k]: { ...(d.sections[k] || {}), ...patch } } }))
  const setItem = (k: string, list: string, i: number, field: string, v: string, n: number) => {
    const cur = Array.isArray(sec(k)[list]) ? [...sec(k)[list]] : []
    while (cur.length < n) cur.push({})
    cur[i] = { ...(cur[i] || {}), [field]: v }
    setSec(k, { [list]: cur })
  }

  const save = async () => {
    setSaving(true); setMsg('')
    try {
      const r = await fetch('/api/admin/site-content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const j = await r.json()
      if (j.success) { setData({ sections: j.data.sections || {}, bowls: j.data.bowls || {} }); setMsg('Saved. The website and app show it within a minute.') }
      else setMsg(j.error || 'Could not save')
    } catch { setMsg('Could not save. Check your internet.') }
    setSaving(false)
  }

  const groups = useMemo(() => Array.from(new Set(schema.map((s) => s.group))), [schema])

  if (err) return <div className="p-6 text-red-600">{err}</div>
  if (!schema.length) return <div className="p-6">Loading…</div>

  return (
    <div className="p-4 sm:p-8 space-y-6 max-w-4xl pb-28">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Website &amp; App Content</h2>
        <p className="text-slate-500 mt-1 text-sm">Change words, pictures and switch sections on or off. Empty boxes keep what is live today (shown in grey). The design and animations stay the same.</p>
      </div>

      {groups.map((g) => (
        <div key={g} className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">{g}</h3>
          {schema.filter((s) => s.group === g).map((s) => {
            const v = sec(s.key)
            const on = v.enabled !== false
            const isOpen = open === s.key
            return (
              <div key={s.key} className="bg-white rounded-xl border">
                <div className="flex items-center gap-3 p-4">
                  <button type="button" className="flex-1 text-left min-w-0" onClick={() => setOpen(isOpen ? '' : s.key)}>
                    <div className="font-semibold truncate">{s.title}</div>
                    <div className="text-xs text-slate-500">{s.help}</div>
                  </button>
                  {s.toggle && (
                    <label className="flex items-center gap-2 text-sm shrink-0">
                      <input type="checkbox" checked={on} onChange={(e) => setSec(s.key, { enabled: e.target.checked ? undefined : false })} className="h-4 w-4" />
                      {on ? 'Showing' : 'Hidden'}
                    </label>
                  )}
                  <button type="button" onClick={() => setOpen(isOpen ? '' : s.key)} className="text-sm text-orange-600 shrink-0">{isOpen ? 'Close' : 'Edit'}</button>
                </div>
                {isOpen && (
                  <div className="border-t p-4 space-y-5">
                    {s.fields.length > 0 && (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {s.fields.map((f) => (
                          <label key={f.key} className="text-sm font-medium block">{f.label}
                            <Input f={f} value={v[f.key] || ''} placeholder={f.def} onChange={(x) => setSec(s.key, { [f.key]: x })} />
                          </label>
                        ))}
                      </div>
                    )}
                    {s.lists.map((l) => (
                      <div key={l.key} className="space-y-3">
                        <div className="text-sm font-semibold">{l.label}</div>
                        {l.defaults.map((d, i) => (
                          <details key={i} className="rounded-lg border bg-slate-50/60">
                            <summary className="cursor-pointer px-3 py-2 text-sm font-medium">{l.itemLabels[i]}{d.name || d.title ? ` · ${(v[l.key]?.[i]?.name || v[l.key]?.[i]?.title || d.name || d.title || '').replace(/\n/g, ' ')}` : ''}</summary>
                            <div className="p-3 grid sm:grid-cols-2 gap-3">
                              {l.fields.map((f) => (
                                <label key={f.key} className={`text-sm font-medium block ${f.kind === 'long' || f.kind === 'image' ? 'sm:col-span-2' : ''}`}>{f.label}
                                  <Input f={f} value={v[l.key]?.[i]?.[f.key] || ''} placeholder={d[f.key] || ''} onChange={(x) => setItem(s.key, l.key, i, f.key, x, l.defaults.length)} />
                                </label>
                              ))}
                            </div>
                          </details>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ))}

      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Bowl photos (website &amp; app)</h3>
        <div className="bg-white rounded-xl border p-4 space-y-3">
          <p className="text-sm text-slate-500">The bowl photo used for each product in lists, search, the store tiles and the Bestsellers row. Upload a PNG with no background, bowl fully visible. Leave as is to keep the built-in photo.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {products.map((p) => {
              const k = slug(p.name)
              return (
                <div key={k} className="rounded-lg border p-3">
                  <div className="text-sm font-medium mb-2">{p.name} <span className="text-xs text-slate-400">{p.category}</span></div>
                  <ImageBox value={data.bowls[k] || ''} placeholder={`/images/cutouts/${k}.png`}
                    onChange={(x) => setData((d) => { const b = { ...d.bowls }; if (x) b[k] = x; else delete b[k]; return { ...d, bowls: b } })} />
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 md:left-64 bg-white/95 border-t p-3 flex items-center gap-3 justify-end z-20">
        {msg && <span className="text-sm text-slate-600 mr-auto">{msg}</span>}
        <button type="button" onClick={save} disabled={saving} className="px-5 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold disabled:opacity-60">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
