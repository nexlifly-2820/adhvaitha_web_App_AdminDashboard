'use client'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { CheckCircle2, KeyRound, Loader2, Save, XCircle } from 'lucide-react'

type Setup = { WA_ACCESS_TOKEN: boolean; WA_PHONE_NUMBER_ID: boolean; WA_APP_SECRET: boolean; WA_VERIFY_TOKEN: boolean; number: string; otpTemplate: string }

const MODES = [
  { id: 'wa_verify', title: 'Login with WhatsApp (works now)', text: 'Customer taps the button, WhatsApp opens with a code, they tap Send and are logged in. No template needed.' },
  { id: 'wa_otp', title: 'WhatsApp OTP (after template approval)', text: 'Customer types their number and gets a code on WhatsApp. Turn on ONLY after the "ambhujakshi_otp" template is Approved in WhatsApp Manager.' },
] as const

export default function WhatsappLoginPage() {
  const [mode, setMode] = useState<'wa_verify' | 'wa_otp'>('wa_verify')
  const [enabled, setEnabled] = useState(true)
  const [setup, setSetup] = useState<Setup | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/admin/login-method', { cache: 'no-store' }).then((r) => r.json()).then((j) => {
      if (j.success) { setMode(j.mode); setEnabled(j.whatsappEnabled); setSetup(j.setup) }
    }).catch(() => toast.error('Could not load settings'))
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      const j = await fetch('/api/admin/login-method', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode, whatsappEnabled: enabled }) }).then((r) => r.json())
      if (!j.success) throw new Error()
      toast.success('Saved. The app and website use it right away.')
    } catch { toast.error('Save failed') } finally { setSaving(false) }
  }

  const row = (label: string, ok: boolean) => (
    <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <span className="font-mono">{label}</span>
      {ok ? <span className="flex items-center gap-1 text-green-600"><CheckCircle2 className="h-4 w-4" /> set</span>
          : <span className="flex items-center gap-1 text-red-600"><XCircle className="h-4 w-4" /> missing in Vercel</span>}
    </div>
  )

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-green-600" /> WhatsApp login</CardTitle>
          <CardDescription>Choose how customers log in on the app and website. Changes apply immediately — no app update needed.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Show WhatsApp login (email login always stays available)
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            {MODES.map((m) => (
              <button key={m.id} type="button" onClick={() => setMode(m.id)}
                className={`rounded-lg border p-4 text-left transition ${mode === m.id ? 'border-green-600 bg-green-50 dark:bg-green-950' : 'hover:bg-slate-50 dark:hover:bg-slate-900'}`}>
                <p className="font-medium">{m.title}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{m.text}</p>
              </button>
            ))}
          </div>
          <Button onClick={save} disabled={saving} className="bg-green-600 hover:bg-green-700">
            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />} Save
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Server setup check</CardTitle>
          <CardDescription>Values are never shown here — only whether they are set in Vercel.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {!setup ? <p className="text-sm text-slate-500">Checking…</p> : <>
            {row('WA_ACCESS_TOKEN', setup.WA_ACCESS_TOKEN)}
            {row('WA_PHONE_NUMBER_ID', setup.WA_PHONE_NUMBER_ID)}
            {row('WA_APP_SECRET', setup.WA_APP_SECRET)}
            {row('WA_VERIFY_TOKEN', setup.WA_VERIFY_TOKEN)}
            <p className="pt-2 text-sm text-slate-600 dark:text-slate-300">Business number: +{setup.number} · OTP template: {setup.otpTemplate}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">Webhook URL for Meta: <span className="font-mono">https://admin.adhvaithafoods.in/api/whatsapp/webhook</span></p>
          </>}
        </CardContent>
      </Card>
    </div>
  )
}
