// Website & App content (doc "site_content").
// Every section of the website and the app that is not product data can be changed here:
// switch a section on/off, change its words and swap its pictures. Anything left empty keeps
// what the website/app shows today, so nothing changes until you type something.
// Edited in Admin → App → Website & App Content.
import { readDoc, writeDoc } from '@/lib/reviewInbox'

export type FieldKind = 'text' | 'long' | 'image' | 'link' | 'tags'
export interface Field { key: string; label: string; kind: FieldKind; def: string }
export interface ItemList { key: string; label: string; itemLabel: (i: number) => string; fields: Field[]; defaults: Record<string, string>[] }
export interface Section { key: string; group: 'Website' | 'App' | 'Website & App'; title: string; help: string; toggle: boolean; fields: Field[]; lists: ItemList[] }

const f = (key: string, label: string, def = '', kind: FieldKind = 'text'): Field => ({ key, label, kind, def })

// ───────────── Section list (defaults = exactly what is live today) ─────────────
export const SECTIONS: Section[] = [
  {
    key: 'web_signature', group: 'Website', title: 'Home · Signature foods (4 stamps)', toggle: true,
    help: 'The four coloured stamp cards under the shop row.',
    fields: [f('big', 'Title (big word)', 'SIGNATURE'), f('script', 'Title (script word)', 'foods')],
    lists: [{
      key: 'cards', label: 'Stamp cards', itemLabel: (i) => `Card ${i + 1}`,
      fields: [f('name', 'Name'), f('desc', 'Line', '', 'long'), f('tags', 'Tags (comma separated)', '', 'tags'), f('image', 'Picture', '', 'image'), f('href', 'Opens', '', 'link')],
      defaults: [
        { name: 'Avakaya', desc: 'Raw Mango, Guntur Chilli, Sesame Oil. Grandma’s Kiss.', tags: '# KAARAM, # SUMMER IN A JAR', image: '/images/bowls/pickle_maagaya.png', href: '/products?category=Prepared%20Foods#shop' },
        { name: 'Gongura', desc: 'Tangy Sorrel Leaves, Garlic & Chilli. That’s How Andhra Eats.', tags: '# PULUPU, # ANDHRA MATTA', image: '/images/bowls/pickle_gongura.png', href: '/products?category=Prepared%20Foods#shop' },
        { name: 'Podis', desc: 'Stone-Ground, Hot Rice, A Spoon of Ghee. Amma’s Recipe.', tags: '# ALL THE FEELS, # I’M COMING HOME', image: '/images/bowls/sp_kura_karam_podi.png', href: '/products?category=Salts,%20spices,%20soups#shop' },
        { name: 'Sweets', desc: 'Millet Laddus & Jaggery Treats. Sweet-Strong, Just Right.', tags: '# TEA TIME, # ONE MORE PLEASE', image: '/images/bowls/sweet_dryfruit_laddu.png', href: '/products?category=Indian%20Sweets%20%26%20Snacks#shop' },
      ],
    }],
  },
  {
    key: 'web_promise', group: 'Website', title: 'Home · Adhvaitha Promise', toggle: true,
    help: 'The story tabs (Home Recipes / Small Batches / Our Promise), the heading over the photo cards and the badge beside them.',
    fields: [f('socialTitle', 'Heading over the photo cards', 'FROM OUR KITCHEN IN DESHMUKHI TO HOMES ACROSS INDIA'), f('badgeBig', 'Badge · big word', 'MADE'), f('badgeSmall', 'Badge · small line', 'with Amma’s Love')],
    lists: [
      {
        key: 'stories', label: 'Story tabs', itemLabel: (i) => `Tab ${i + 1}`,
        fields: [f('name', 'Tab name'), f('role', 'Under the name'), f('image', 'Picture', '', 'image'), f('title', 'Big title'), f('subtitle', 'Script line'),
          f('col1Para1', 'Left column · paragraph 1', '', 'long'), f('col1Para2', 'Left column · paragraph 2', '', 'long'), f('col2Para1', 'Right column · paragraph 1', '', 'long'), f('col2Para2', 'Right column · paragraph 2', '', 'long')],
        defaults: [
          { name: 'Home Recipes', role: 'The heart of Ambhujakshi', image: '/images/promise_grandmother.png', title: 'THE TASTE OF HOME', subtitle: 'in Every Jar' },
          { name: 'Small Batches', role: 'Made at our Deshmukhi kitchen', image: '/images/Second_Generation.png', title: 'MADE BY HAND', subtitle: 'with Care' },
          { name: 'Our Promise', role: 'Ambhujakshi by Adhvaitha Foods', image: '/images/promise_trust.png', title: 'HONEST FOOD', subtitle: 'for Every Family' },
        ],
      },
      {
        key: 'social', label: 'Photo cards', itemLabel: (i) => `Photo ${i + 1}`,
        fields: [f('src', 'Picture', '', 'image'), f('caption', 'Caption')],
        defaults: [
          { src: '/images/promise_child_eating.jpg', caption: 'Pure Joy at First Bite' },
          { src: '/images/promise_family.png', caption: 'Tradition on Every Table' },
          { src: '/images/Second_Generation.png', caption: 'Made by Hand' },
          { src: '/images/promise_trust.png', caption: '' },
        ],
      },
    ],
  },
  {
    key: 'web_how', group: 'Website', title: 'How We Make It page', toggle: false,
    help: 'The process steps (timeline) and the podi varieties pop-up cards on the How We Make It page.',
    fields: [],
    lists: [
      {
        key: 'steps', label: 'Process steps', itemLabel: (i) => `Step ${i + 1}`,
        fields: [f('t', 'Step title'), f('te', 'Small label'), f('b', 'Text', '', 'long'), f('p1', 'Main photo', '', 'image')],
        defaults: [
          { t: 'WASH & PREP', te: 'PURITY', p1: '/images/process/washing-prep.jpg' },
          { t: 'DRY & CURE', te: 'SLOW CURED', p1: '/images/process/sun-drying.jpg' },
          { t: 'FRESH GRIND', te: 'FRESH GROUND', p1: '/images/process/stone-grinding.jpg' },
          { t: 'HAND PACKED', te: 'HAND PACKED', p1: '' },
        ],
      },
      {
        key: 'podis', label: 'Podi varieties', itemLabel: (i) => `Podi ${i + 1}`,
        fields: [f('name', 'Name'), f('kanji', 'Big name in pop-up'), f('tagA', 'Tag 1'), f('tagB', 'Tag 2'), f('desc', 'Text', '', 'long'), f('img', 'Picture', '', 'image')],
        defaults: [
          { name: 'KANDI PODI', kanji: 'KANDI PODI', tagA: 'ROASTED TOOR DAL', tagB: 'GUNPOWDER', img: '/images/cutouts/podi-1.png' },
          { name: 'KARIVEPAKU', kanji: 'KARIVEPAKU', tagA: 'CURRY LEAF', tagB: 'AROMATIC', img: '/images/cutouts/podi-2.png' },
          { name: 'NUVVULA PODI', kanji: 'NUVVULA PODI', tagA: 'ROASTED SESAME', tagB: 'EARTHY', img: '/images/cutouts/podi-3.png' },
          { name: 'VELLULLI KARAM', kanji: 'VELLULLI KARAM', tagA: 'GARLIC CHILLI', tagB: 'FIERY', img: '/images/cutouts/podi-4.png' },
        ],
      },
    ],
  },
  {
    key: 'web_nav', group: 'Website', title: 'Top menu', toggle: false,
    help: 'The words of the top menu links and the 4 category cards in the Products drop-down.',
    fields: [],
    lists: [
      {
        key: 'links', label: 'Menu links', itemLabel: (i) => ['Home', 'Products', 'Our Story', 'Recipes', 'About', 'Contact'][i],
        fields: [f('label', 'Word shown')],
        defaults: [{ label: 'Home' }, { label: 'Products' }, { label: 'Our Story' }, { label: 'Recipes' }, { label: 'About' }, { label: 'Contact' }],
      },
      {
        key: 'cats', label: 'Products drop-down cards', itemLabel: (i) => `Card ${i + 1}`,
        fields: [f('title', 'Title'), f('sub', 'Line'), f('img', 'Picture', '', 'image')],
        defaults: [
          { title: 'PREPARED FOODS', sub: 'Traditional Pickles', img: '/images/products/mango-pickle.jpg' },
          { title: 'SALTS, SPICES, SOUPS', sub: 'Aromatic Masalas & Podis', img: '/images/products/biryani-masala.jpg' },
          { title: 'READY-TO-EAT SAVOURIES', sub: 'Crunchy Snacks & Namkeen', img: '/images/products/chakodi.jpg' },
          { title: 'INDIAN SWEETS & SNACKS', sub: 'Traditional Sweets & Laddus', img: '/images/products/Dry_Fruits_Laddu_(premium_dry_fruits_laddu).jpeg' },
          { title: 'GROCERIES', sub: 'Flours, Spices & Rock Salt', img: '/images/cutouts/ragi-flour.png' },
        ],
      },
    ],
  },
  {
    key: 'deals', group: 'Website & App', title: 'Home · Deal story cards', toggle: true,
    help: 'The animated story cards row (Pickle Mela, Podi Corner…). Changes show on both the website and the app.',
    fields: [f('heading', 'Row heading (website)', 'Deals from Amma’s kitchen')],
    lists: [{
      key: 'cards', label: 'Cards', itemLabel: (i) => ['Pickles', 'Podis', 'Snacks', 'Sweets', 'Favourites', 'Budget'][i] || `Card ${i + 1}`,
      fields: [f('title', 'Title'), f('pill', 'Ribbon line'), f('tags', 'Flip taglines (comma separated)', '', 'tags'), f('word', 'Big animated word (website)')],
      defaults: [
        { title: 'Pickle Mela', pill: 'Sun-cured in sesame oil', tags: 'Sun-cured, Sesame oil, Small batch', word: 'AVAKAYA' },
        { title: 'Podi Corner', pill: 'Stone-ground fresh', tags: 'Stone-ground, Roasted fresh, No colours added', word: 'KARAM' },
        { title: 'Tea-time Crunch', pill: 'Fried fresh every week', tags: 'Fried fresh, Groundnut oil, Extra crunchy', word: 'CRUNCH' },
        { title: 'Sweet Moments', pill: 'Jaggery, ghee, millets', tags: 'Pure ghee, Jaggery sweet, Millet goodness', word: 'MITHAI' },
        { title: 'Amma’s Favourites', pill: 'Most loved this month', tags: 'Most loved, Family picks, Made by hand', word: 'AMMA’S' },
        { title: 'Under ₹199', pill: 'Small jars, big taste', tags: 'Small jars, Try them all, Big taste', word: '₹199' },
      ],
    }],
  },
  {
    key: 'app_pantry', group: 'App', title: 'App home · Pantry Shelf (Groceries)', toggle: true,
    help: 'The wooden pantry shelf with glass jars. Jars, sizes and prices come from Products with category Groceries.',
    fields: [
      f('kicker', 'Small line on top', 'FRESH FROM THE PANTRY'), f('title', 'Title', "Amma's Pantry Shelf"),
      f('sub', 'Line under the title', 'Tap a jar to take it off the shelf'), f('viewAll', 'Link text', 'View all groceries'),
      f('style', 'Shelf look: 3d or flat', '3d'),
    ],
    lists: [],
  },
  {
    key: 'app_video_title', group: 'App', title: 'App home · Video title', toggle: true,
    help: 'The framed title above the home video (red brackets). Change the words when you change the video. The last word shows big and bold. Switch off to show the video with no title.',
    fields: [
      f('kicker', 'Small line on top', 'NOW PLAYING'),
      f('title', 'Title (last word becomes bold)', 'Gongura Pickles'),
    ],
    lists: [],
  },
  {
    key: 'app_signoff', group: 'App', title: 'App home · Sign-off (last section)', toggle: true,
    help: 'The last part of the home screen: help cards, trust chips (FSSAI licence always shown), the big sign-off words and the brand line.',
    fields: [
      f('freeAbove', 'Free delivery above (₹)', '499'),
      f('chip2', 'Trust chip 2', 'No preservatives'), f('chip3', 'Trust chip 3', 'Small batches'), f('chip4', 'Trust chip 4', 'Pan-India delivery'),
      f('signoff', 'Big sign-off words (one per line, or split with |)', 'Homemade. | Handmade. | Amma made.'),
      f('madeIn', 'Made in', 'Deshmukhi, Telangana'),
    ],
    lists: [],
  },
  {
    key: 'app_store', group: 'App', title: 'App home · Best Sellers block', toggle: true,
    help: 'The terrace story banner, offer chips, store tiles, combo banner and Amma’s Bestsellers row. Prices always come from Products.',
    fields: [
      f('bannerOn', 'Story banner on? (yes / no)', 'yes'), f('bannerPre', 'Banner small line', 'AMMA’S KITCHEN PRESENTS'), f('bannerTitle', 'Banner title', 'Andhra Ruchulu'),
      f('line1', 'Banner line 1', 'Sun-cured in clay jaadis'), f('line2', 'Banner line 2', 'Made the way Amma makes it'), f('line3', 'Banner line 3', 'Fresh batches every week'),
      f('codChip', 'Last offer chip', 'Cash on Delivery'),
      f('bigTile', 'Big tile name', 'Pickles'),
      f('comboTitle', 'Combo banner title', 'Build your Combo Box'),
      f('bestA', 'Row title (first word)', 'Amma’s'), f('bestB', 'Row title (coloured word)', 'Bestsellers'),
    ],
    lists: [
      {
        key: 'tiles', label: 'Store tiles', itemLabel: (i) => ['Podi tile', 'Snacks tile', 'Sweets tile', 'Combo tile'][i],
        fields: [f('title', 'Name (use a new line for 2 lines)', '', 'long'), f('pill', 'Pill left word'), f('pillB', 'Pill right word (empty = live number)')],
        defaults: [
          { title: 'Podi\nCorner', pill: 'Starting at', pillB: '' },
          { title: 'Tea-time\nSnacks', pill: 'Up to', pillB: '' },
          { title: 'Sweets &\nLaddus', pill: 'Made with', pillB: 'Ghee' },
          { title: 'Combo\nBox', pill: 'Save up to', pillB: '' },
        ],
      },
      {
        key: 'chips', label: 'Small chip on product cards', itemLabel: (i) => ['Pickles', 'Podis', 'Snacks', 'Sweets'][i],
        fields: [f('text', 'Chip text')],
        defaults: [{ text: 'Sesame oil' }, { text: 'Stone-ground' }, { text: 'Fried fresh' }, { text: 'Pure ghee' }],
      },
    ],
  },
]

// ───────────── Storage ─────────────
export interface SiteContent { sections: Record<string, any>; bowls: Record<string, string>; updatedAt?: string }

const clip = (v: unknown, max = 2000) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max)

export function cleanSiteContent(d: any): SiteContent {
  const out: SiteContent = { sections: {}, bowls: {} }
  for (const s of SECTIONS) {
    const src = d?.sections?.[s.key] || {}
    const o: any = {}
    if (s.toggle && src.enabled === false) o.enabled = false
    for (const fl of s.fields) { const v = clip(src[fl.key]); if (v) o[fl.key] = v }
    for (const l of s.lists) {
      const arr = Array.isArray(src[l.key]) ? src[l.key] : []
      const items = l.defaults.map((_, i) => {
        const it: any = {}
        for (const fl of l.fields) { const v = clip(arr[i]?.[fl.key]); if (v) it[fl.key] = v }
        return it
      })
      if (items.some((it) => Object.keys(it).length)) o[l.key] = items
    }
    if (Object.keys(o).length) out.sections[s.key] = o
  }
  const b = d?.bowls && typeof d.bowls === 'object' ? d.bowls : {}
  for (const [k, v] of Object.entries(b)) {
    const slug = String(k).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
    const url = clip(v, 600)
    if (slug && /^https:\/\//.test(url)) out.bowls[slug] = url
  }
  return out
}

export async function readSiteContent(): Promise<SiteContent> {
  return cleanSiteContent(await readDoc('site_content'))
}

export async function writeSiteContent(d: any): Promise<SiteContent> {
  const c = { ...cleanSiteContent(d), updatedAt: new Date().toISOString() }
  await writeDoc('site_content', c)
  return c
}

// What the admin page needs to draw the form (functions removed so it can be sent as JSON)
export const SCHEMA = SECTIONS.map((s) => ({ ...s, lists: s.lists.map((l) => ({ ...l, itemLabels: l.defaults.map((_, i) => l.itemLabel(i)), itemLabel: undefined })) }))
