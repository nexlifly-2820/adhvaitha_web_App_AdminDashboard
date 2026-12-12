'use client'
import React, { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Download, Loader2, Mail, Trash2 } from 'lucide-react'

type Sub = { email: string; source: string; createdAt: string }

export default function NewsletterSubscribersPage() {
  const [items, setItems] = useState<Sub[] | null>(null)
  const [q, setQ] = useState('')

  const load = async () => {
    try {
      const r = await fetch('/api/admin/newsletter', { cache: 'no-store' })
      const j = await r.json()
      if (!j.success) throw new Error(j.error)
      setItems(j.data || [])
    } catch (e: any) {
      toast.error(e?.message || 'Could not load subscribers')
      setItems([])
    }
  }
  useEffect(() => { load() }, [])

  const shown = useMemo(() => (items || []).filter((x) => !q || x.email.includes(q.toLowerCase())), [items, q])

  const remove = async (email: string) => {
    if (!confirm(`Remove ${email} from the list?`)) return
    const r = await fetch(`/api/admin/newsletter?email=${encodeURIComponent(email)}`, { method: 'DELETE' })
    const j = await r.json().catch(() => ({}))
    if (j.success) { toast.success('Removed'); load() } else toast.error(j.error || 'Failed')
  }

  const exportCsv = () => {
    const rows = [['email', 'source', 'subscribed_at'], ...(items || []).map((x) => [x.email, x.source, x.createdAt])]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2"><Mail className="h-5 w-5 text-orange-500" /> Newsletter subscribers</CardTitle>
            <CardDescription>Emails from the website footer “Subscribe” form. Contact-page messages are in Customer CRM → Support Inquiries.</CardDescription>
          </div>
          <Button onClick={exportCsv} disabled={!items?.length} className="w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input placeholder="Search email…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
          {items === null ? (
            <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
          ) : shown.length === 0 ? (
            <p className="text-sm text-slate-500">No subscribers yet.</p>
          ) : (
            <div className="divide-y rounded-md border">
              <div className="hidden grid-cols-[1fr_120px_180px_48px] gap-3 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase text-slate-500 sm:grid">
                <span>Email</span><span>Source</span><span>Subscribed</span><span />
              </div>
              {shown.map((x) => (
                <div key={x.email} className="grid grid-cols-[1fr_auto] gap-2 px-3 py-2 text-sm sm:grid-cols-[1fr_120px_180px_48px] sm:items-center sm:gap-3">
                  <span className="break-all font-medium">{x.email}</span>
                  <span className="hidden text-slate-500 sm:block">{x.source}</span>
                  <span className="hidden text-slate-500 sm:block">{x.createdAt ? new Date(x.createdAt).toLocaleString('en-IN') : ''}</span>
                  <Button variant="ghost" size="icon" onClick={() => remove(x.email)} aria-label={`Remove ${x.email}`}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                  <span className="col-span-2 text-xs text-slate-500 sm:hidden">{x.source} · {x.createdAt ? new Date(x.createdAt).toLocaleString('en-IN') : ''}</span>
                </div>
              ))}
            </div>
          )}
          {items && items.length > 0 && <p className="text-xs text-slate-500">{items.length} subscriber{items.length === 1 ? '' : 's'} in total.</p>}
        </CardContent>
      </Card>
    </div>
  )
}
