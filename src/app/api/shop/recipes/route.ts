import { NextResponse } from 'next/server';
import { readRecipeBook } from '@/lib/recipeBook';

export const dynamic = 'force-dynamic';

// Public: published recipes for the website. items = null means "admin has not saved any yet".
export async function GET() {
  try {
    const items = await readRecipeBook();
    return NextResponse.json({ success: true, items: items ? items.filter((r) => r.published !== false) : null });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Failed' }, { status: 500 });
  }
}
