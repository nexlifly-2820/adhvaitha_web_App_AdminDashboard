'use client'
import React, { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { ArrowDown, ArrowUp, ChefHat, Eye, EyeOff, Loader2, Plus, Save, Trash2, Upload, X } from 'lucide-react'

type Group = { group: string; items: string[] }
type Recipe = {
  slug: string; title: string; category: string; tags: string[]; product: string; productSlug: string; image: string
  prepTime: string; cookTime: string; serves: string; intro: string; ingredients: Group[]; steps: string[]
  tip?: string; storage?: string | null; published: boolean
}

const SITE = 'https://adhvaithafoods.in'
const CATEGORIES = ['Breakfast', 'Rice & Mains', 'Curries', 'Snacks & Sides', 'Sweets']
const imgSrc = (u: string) => (!u ? '' : u.startsWith('/') ? SITE + u : u)
const blank = (): Recipe => ({
  slug: '', title: 'New recipe', category: 'Rice & Mains', tags: [], product: '', productSlug: '', image: '',
  prepTime: '10 mins', cookTime: '15 mins', serves: '2', intro: '', ingredients: [{ group: 'Ingredients', items: [] }],
  steps: [], tip: '', storage: '', published: false,
})
// Groups are edited as text: "## Group name" lines start a group, every other line is one item.
const groupsToText = (g: Group[]) => g.map((x) => `## ${x.group}\n${x.items.join('\n')}`).join('\n\n')
const textToGroups = (t: string): Group[] => {
  const out: Group[] = []
  for (const raw of t.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('##')) out.push({ group: line.replace(/^#+/, '').trim(), items: [] })
    else { if (!out.length) out.push({ group: 'Ingredients', items: [] }); out[out.length - 1].items.push(line) }
  }
  return out.filter((g) => g.items.length)
}

export default function RecipeBookPage() {
  const [items, setItems] = useState<Recipe[] | null>(null)
  const [fromStarter, setFromStarter] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<number | null>(null)
  const [ingText, setIngText] = useState('')
  const [uploading, setUploading] = useState(false)

  const loadStarters = async () => {
    const s = await fetch('/data/recipe-starters.json', { cache: 'no-store' }).then((r) => r.json())
    return s as Recipe[]
  }
  useEffect(() => {
    (async () => {
      try {
        const j = await fetch('/api/admin/recipe-book', { cache: 'no-store' }).then((r) => r.json())
        if (!j.success) throw new Error(j.error)
        if (Array.isArray(j.items)) setItems(j.items)
        else { setItems(await loadStarters()); setFromStarter(true) }
      } catch (e: any) { toast.error(e?.message || 'Could not load recipes'); setItems([]) }
    })()
  }, [])

  const update = (i: number, patch: Partial<Recipe>) => {
    setItems((xs) => (xs || []).map((x, k) => (k === i ? { ...x, ...patch } : x))); setDirty(true)
  }
  const move = (i: number, d: number) => {
    setItems((xs) => { const a = [...(xs || [])]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a }); setDirty(true)
  }
  const remove = (i: number) => {
    if (!confirm(`Delete "${items?.[i]?.title}"? It disappears from the website after you press Save.`)) return
    setItems((xs) => (xs || []).filter((_, k) => k !== i)); setDirty(true); setEdit(null)
  }
  const add = () => { const n = (items || []).length; setItems([...(items || []), blank()]); openEdit(n, blank()); setDirty(true) }
  const openEdit = (i: number, r?: Recipe) => { setEdit(i); setIngText(groupsToText((r || items![i]).ingredients)) }

  const save = async () => {
    setSaving(true)
    try {
      const r = await fetch('/api/admin/recipe-book', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) })
      const j = await r.json()
      if (!j.success) throw new Error(j.error)
      setItems(j.items); setDirty(false); setFromStarter(false); toast.success('Saved. The website updates within a minute.')
    } catch (e: any) { toast.error(e?.message || 'Save failed') } finally { setSaving(false) }
  }

  const upload = async (i: number, f: File) => {
    setUploading(true)
    try {
      const fd = new FormData(); fd.append('file', f); fd.append('folder', 'website/recipes')
      const j = await fetch('/api/upload/r2', { method: 'POST', body: fd }).then((r) => r.json())
      if (!j.url) throw new Error(j.error || 'Upload failed')
      update(i, { image: j.url }); toast.success('Photo uploaded')
    } catch (e: any) { toast.error(e?.message || 'Upload failed') } finally { setUploading(false) }
  }

  const shown = useMemo(() => (items || []).map((r, i) => ({ r, i })).filter(({ r }) => !q || `${r.title} ${r.product} ${r.category}`.toLowerCase().includes(q.toLowerCase())), [items, q])
  const cur = edit !== null && items ? items[edit] : null

  if (!items) return <div className="flex items-center gap-2 p-6 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading recipes…</div>

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2"><ChefHat className="h-5 w-5 text-orange-500" /> Recipe book</CardTitle>
            <CardDescription>Recipes shown on adhvaithafoods.in/recipes. {items.length} recipes, {items.filter((r) => r.published).length} visible.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={add}><Plus className="mr-1 h-4 w-4" /> Add recipe</Button>
            <Button onClick={save} disabled={saving || (!dirty && !fromStarter)} className="bg-orange-500 hover:bg-orange-600">
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />} Save
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {fromStarter && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">These are the starter recipes the website shows now. Edit anything and press <b>Save</b> to take control of them from here.</p>}
          {dirty && <p className="text-sm text-orange-600">You have unsaved changes.</p>}
          <Input placeholder="Search recipes or products…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="divide-y rounded-md border">
            {shown.map(({ r, i }) => (
              <div key={i} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
                <img src={imgSrc(r.image)} alt="" className="h-16 w-16 shrink-0 rounded-md bg-slate-100 object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.title}</p>
                  <p className="truncate text-xs text-slate-500">{r.category} · {r.product || 'No product'} · {r.prepTime} + {r.cookTime}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button size="icon" variant="ghost" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></Button>
                  <Button size="sm" variant="outline" onClick={() => update(i, { published: !r.published })}>
                    {r.published ? <><Eye className="mr-1 h-4 w-4" /> Visible</> : <><EyeOff className="mr-1 h-4 w-4" /> Hidden</>}
                  </Button>
                  <Button size="sm" onClick={() => openEdit(i)}>Edit</Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(i)} aria-label="Delete"><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              </div>
            ))}
            {!shown.length && <p className="p-6 text-center text-sm text-slate-500">No recipes found.</p>}
          </div>
        </CardContent>
      </Card>

      {cur && edit !== null && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setEdit(null)}>
          <div className="h-full w-full max-w-2xl overflow-y-auto bg-white p-4 shadow-xl dark:bg-slate-900 md:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Edit recipe</h2>
              <Button size="icon" variant="ghost" onClick={() => setEdit(null)}><X className="h-5 w-5" /></Button>
            </div>
            <div className="space-y-4 text-sm">
              <Field label="Title"><Input value={cur.title} onChange={(e) => update(edit, { title: e.target.value })} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Category">
                  <select className="h-10 w-full rounded-md border px-3 dark:bg-slate-800" value={cur.category} onChange={(e) => update(edit, { category: e.target.value })}>
                    {Array.from(new Set([...CATEGORIES, cur.category])).map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Tags (comma separated)"><Input value={cur.tags.join(', ')} onChange={(e) => update(edit, { tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Prep time"><Input value={cur.prepTime} onChange={(e) => update(edit, { prepTime: e.target.value })} /></Field>
                <Field label="Cook time"><Input value={cur.cookTime} onChange={(e) => update(edit, { cookTime: e.target.value })} /></Field>
                <Field label="Serves"><Input value={cur.serves} onChange={(e) => update(edit, { serves: e.target.value })} /></Field>
              </div>
              <Field label="Featured product (exact name as in Products)"><Input value={cur.product} onChange={(e) => update(edit, { product: e.target.value, productSlug: '' })} /></Field>
              <Field label="Photo">
                <div className="flex items-center gap-3">
                  {cur.image && <img src={imgSrc(cur.image)} alt="" className="h-20 w-20 rounded-md object-cover" />}
                  <div className="flex-1 space-y-2">
                    <Input value={cur.image} onChange={(e) => update(edit, { image: e.target.value })} placeholder="Image URL" />
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-3 py-1.5 hover:bg-slate-50">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload photo
                      <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(edit, e.target.files[0])} />
                    </label>
                  </div>
                </div>
              </Field>
              <Field label="Intro"><textarea className="min-h-24 w-full rounded-md border p-2 dark:bg-slate-800" value={cur.intro} onChange={(e) => update(edit, { intro: e.target.value })} /></Field>
              <Field label="Ingredients — start a group with ## Group name, then one ingredient per line">
                <textarea className="min-h-40 w-full rounded-md border p-2 font-mono text-xs dark:bg-slate-800" value={ingText}
                  onChange={(e) => { setIngText(e.target.value); update(edit, { ingredients: textToGroups(e.target.value) }) }} />
              </Field>
              <Field label="Steps — one step per line">
                <textarea className="min-h-40 w-full rounded-md border p-2 dark:bg-slate-800" value={cur.steps.join('\n')}
                  onChange={(e) => update(edit, { steps: e.target.value.split('\n') })} onBlur={() => update(edit, { steps: cur.steps.map((s) => s.trim()).filter(Boolean) })} />
              </Field>
              <Field label="Pro tip"><textarea className="min-h-16 w-full rounded-md border p-2 dark:bg-slate-800" value={cur.tip || ''} onChange={(e) => update(edit, { tip: e.target.value })} /></Field>
              <Field label="Storage note (optional)"><Input value={cur.storage || ''} onChange={(e) => update(edit, { storage: e.target.value })} /></Field>
              <label className="flex items-center gap-2"><input type="checkbox" checked={cur.published} onChange={(e) => update(edit, { published: e.target.checked })} /> Show on website</label>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button onClick={() => { setEdit(null); save() }} className="bg-orange-500 hover:bg-orange-600"><Save className="mr-1 h-4 w-4" /> Save all</Button>
                <Button variant="outline" onClick={() => setEdit(null)}>Done</Button>
                <Button variant="ghost" className="text-red-500" onClick={() => remove(edit)}><Trash2 className="mr-1 h-4 w-4" /> Delete</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1"><p className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</p>{children}</div>
}
