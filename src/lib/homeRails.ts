// Website home page shop row (doc "web_home_rails"): the offer bar with countdown and the
// side-scrolling cards under the hero (categories, deals, specials, a big photo/video card, gift store).
// Edited in Admin → App → Shop Settings → "Website home page".
import { readDoc, writeDoc } from '@/lib/reviewInbox'

export type Source = 'manual' | 'deals' | 'under' | 'specials' | 'category' | 'bestsellers' | 'fresh' | 'loved' | 'pairing' | 'combo'
export interface Tab { label: string; source: Source; value: string; products: string[] }
export interface Tile { label: string; note: string; link: string; image: string }
export interface Card {
  id: string
  kind: 'categories' | 'products' | 'feature' | 'gifts'
  enabled: boolean
  title: string
  badge: string
  theme: 'maroon' | 'orange' | 'green' | 'gold' | 'cream'
  tabs: Tab[]
  tiles: Tile[]
  image: string
  video: string
  link: string
  cta: string
}
export interface HomeRails {
  enabled: boolean
  heading: string
  subheading: string
  offerBar: { enabled: boolean; text: string; endsAt: string; link: string }
  cards: Card[]
  showcase: { enabled: boolean; title: string; tabs: Tab[] }
}

const card = (c: Partial<Card> & Pick<Card, 'id' | 'kind' | 'title'>): Card => ({
  enabled: true, badge: '', theme: 'cream', tabs: [], tiles: [], image: '', video: '', link: '', cta: '', ...c,
})

export const DEFAULT_HOME_RAILS: HomeRails = {
  enabled: true,
  heading: "Shop Amma's kitchen",
  subheading: 'Small batches, made fresh and packed the week you order.',
  offerBar: { enabled: false, text: 'Festive offer on all pickles', endsAt: '', link: '/offers' },
  cards: [
    card({ image: '/images/home/range.jpg', id: 'range', kind: 'categories', title: "Explore Amma's range", badge: 'Shop by category', theme: 'maroon' }),
    card({
      image: '/images/home/bestsellers.jpg', id: 'deals', kind: 'products', title: 'Best sellers', badge: 'Most ordered', theme: 'cream',
      tabs: [
        { label: 'Best sellers', source: 'bestsellers', value: '', products: [] },
        { label: 'Best savings', source: 'deals', value: '', products: [] },
      ],
    }),
    card({ image: '/images/home/poster.jpg', id: 'feature', kind: 'feature', title: 'Straight from the kitchen', badge: 'Made this week', theme: 'orange', link: '/products', cta: 'Shop now' }),
    card({
      image: '/images/home/loved.jpg', id: 'loved', kind: 'products', title: 'Most loved', badge: 'The love chart', theme: 'maroon',
      tabs: [{ label: 'Most loved', source: 'loved', value: '', products: [] }],
    }),
    card({ image: '/images/home/gongura.jpg', id: 'gongura', kind: 'feature', title: 'Gongura magic', theme: 'green', link: '/products?q=gongura#shop', cta: 'Shop gongura' }),
    card({
      image: '/images/home/specials.jpg', id: 'specials', kind: 'products', title: 'Ambhujakshi Specials', badge: "Amma's special", theme: 'gold',
      tabs: [
        { label: "Amma's specials", source: 'specials', value: '', products: [] },
        { label: 'Fresh picks', source: 'fresh', value: '', products: [] },
      ],
    }),
    card({ id: 'film', kind: 'feature', title: 'Straight from the kitchen', badge: 'Made this week', theme: 'orange', link: '/products', cta: 'Shop now' }),
    card({
      image: '/images/home/pairing.jpg', id: 'pairing', kind: 'products', title: 'The Art of Pairing', badge: 'Two jars, one meal', theme: 'green',
      tabs: [{ label: 'Pairs', source: 'pairing', value: '', products: [] }],
    }),
    card({ image: '/images/home/crunch.jpg', id: 'crunch', kind: 'feature', title: 'Crunch time', theme: 'gold', link: '/products?category=Ready-to-eat%20savouries#shop', cta: 'Shop snacks' }),
    card({
      image: '/images/home/combo.jpg', id: 'combo', kind: 'products', title: "Amma's Combo Box", badge: 'Pick your jars, save more', theme: 'orange',
      tabs: [{ label: 'In the box', source: 'combo', value: '', products: [] }],
    }),
  ],
  showcase: {
    enabled: true,
    title: "Amma's Favourites",
    tabs: [
      { label: 'Best sellers', source: 'bestsellers', value: '', products: [] },
      { label: 'Fresh picks', source: 'fresh', value: '', products: [] },
      { label: 'Most loved', source: 'loved', value: '', products: [] },
      { label: "Amma's specials", source: 'specials', value: '', products: [] },
      { label: 'Art of Pairing', source: 'pairing', value: '', products: [] },
      { label: 'Under ₹199', source: 'under', value: '199', products: [] },
      { label: 'Pickles', source: 'category', value: 'Pickles', products: [] },
      { label: 'Podis', source: 'category', value: 'Powders', products: [] },
      { label: 'Snacks', source: 'category', value: 'Snacks', products: [] },
      { label: 'Sweets', source: 'category', value: 'Sweets', products: [] },
    ],
  },
}

const txt = (v: any, max: number) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max)
const url = (v: any) => {
  const s = String(v ?? '').trim().slice(0, 500)
  return /^https:\/\/[^\s"'<>]+$/.test(s) || /^\/[^\s"'<>]*$/.test(s) ? s : ''
}
const KINDS = ['categories', 'products', 'feature', 'gifts']
const THEMES = ['maroon', 'orange', 'green', 'gold', 'cream']
const SOURCES = ['manual', 'deals', 'under', 'specials', 'category', 'bestsellers', 'fresh', 'loved', 'pairing', 'combo']

const cleanTabs = (v: any, max: number): Tab[] =>
  (Array.isArray(v) ? v : []).slice(0, max).map((t: any) => ({
    label: txt(t?.label, 24),
    source: SOURCES.includes(t?.source) ? t.source : 'manual',
    value: txt(t?.value, 40),
    products: (Array.isArray(t?.products) ? t.products : String(t?.products ?? '').split('\n')).map((x: any) => txt(x, 80)).filter(Boolean).slice(0, 20),
  })).filter((t: Tab) => t.label)

function cleanCard(c: any, i: number): Card | null {
  const kind = KINDS.includes(c?.kind) ? c.kind : null
  if (!kind) return null
  return {
    id: txt(c.id, 40).replace(/[^a-z0-9_-]/gi, '') || `card${i}`,
    kind,
    enabled: c.enabled !== false,
    title: txt(c.title, 60),
    badge: txt(c.badge, 40),
    theme: THEMES.includes(c.theme) ? c.theme : 'cream',
    tabs: (Array.isArray(c.tabs) ? c.tabs : []).slice(0, 4).map((t: any) => ({
      label: txt(t?.label, 24),
      source: SOURCES.includes(t?.source) ? t.source : 'manual',
      value: txt(t?.value, 40),
      products: (Array.isArray(t?.products) ? t.products : String(t?.products ?? '').split('\n')).map((x: any) => txt(x, 80)).filter(Boolean).slice(0, 12),
    })).filter((t: Tab) => t.label),
    tiles: (Array.isArray(c.tiles) ? c.tiles : []).slice(0, 8).map((t: any) => ({
      label: txt(t?.label, 30), note: txt(t?.note, 30), link: url(t?.link), image: url(t?.image),
    })).filter((t: Tile) => t.label),
    image: url(c.image),
    video: url(c.video),
    link: url(c.link),
    cta: txt(c.cta, 24),
  }
}

export function cleanHomeRails(d: any): HomeRails {
  if (!d || typeof d !== 'object') return DEFAULT_HOME_RAILS
  const ob = d.offerBar || {}
  const cards = (Array.isArray(d.cards) ? d.cards : DEFAULT_HOME_RAILS.cards).slice(0, 10).map(cleanCard).filter(Boolean) as Card[]
  return {
    enabled: d.enabled !== false,
    heading: txt(d.heading ?? DEFAULT_HOME_RAILS.heading, 60),
    subheading: txt(d.subheading ?? DEFAULT_HOME_RAILS.subheading, 120),
    offerBar: {
      enabled: ob.enabled === true,
      text: txt(ob.text, 80),
      endsAt: Number.isFinite(Date.parse(ob.endsAt)) ? new Date(ob.endsAt).toISOString() : '',
      link: url(ob.link),
    },
    cards,
    showcase: d.showcase && typeof d.showcase === 'object'
      ? { enabled: d.showcase.enabled !== false, title: txt(d.showcase.title, 60), tabs: cleanTabs(d.showcase.tabs, 10) }
      : DEFAULT_HOME_RAILS.showcase,
  }
}

export async function readHomeRails(): Promise<HomeRails> {
  const d = await readDoc('web_home_rails').catch(() => null)
  return d ? cleanHomeRails(d) : DEFAULT_HOME_RAILS
}

export async function writeHomeRails(d: any): Promise<HomeRails> {
  const next = cleanHomeRails(d)
  await writeDoc('web_home_rails', { version: 1, ...next, updatedAt: new Date().toISOString() })
  return next
}
