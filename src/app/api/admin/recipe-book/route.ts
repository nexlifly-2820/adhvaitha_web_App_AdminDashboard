import { NextResponse } from 'next/server';
import { readRecipeBook, writeRecipeBook, Recipe } from '@/lib/recipeBook';

export const dynamic = 'force-dynamic';

const slugify = (s: string) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const str = (v: any, n = 4000) => String(v ?? '').trim().slice(0, n);
const list = (v: any) => (Array.isArray(v) ? v : []).map((x) => str(x, 600)).filter(Boolean);

// Admin only (middleware): read all recipes (including hidden), save the whole list.
export async function GET() {
  try {
    return NextResponse.json({ success: true, items: await readRecipeBook() });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Failed' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const seen = new Set<string>();
    const items: Recipe[] = [];
    for (const r of Array.isArray(body?.items) ? body.items : []) {
      const title = str(r?.title, 160);
      if (!title) continue;
      let slug = slugify(r?.slug || title) || slugify(title);
      while (seen.has(slug)) slug += '-2';
      seen.add(slug);
      const product = str(r?.product, 120);
      items.push({
        slug, title, category: str(r?.category, 60) || 'Rice & Mains', tags: list(r?.tags).slice(0, 8),
        product, productSlug: slugify(r?.productSlug || product), image: str(r?.image, 1000),
        prepTime: str(r?.prepTime, 40), cookTime: str(r?.cookTime, 40), serves: str(r?.serves, 40),
        intro: str(r?.intro, 3000),
        ingredients: (Array.isArray(r?.ingredients) ? r.ingredients : []).map((g: any) => ({ group: str(g?.group, 80), items: list(g?.items) })).filter((g: any) => g.items.length),
        steps: list(r?.steps), tip: str(r?.tip, 1000), storage: str(r?.storage, 1000) || null,
        published: r?.published !== false,
      });
    }
    await writeRecipeBook(items);
    return NextResponse.json({ success: true, items });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Failed' }, { status: 500 });
  }
}
