import { readDoc, writeDoc } from '@/lib/reviewInbox';

// Website Recipes page content (doc "web_recipe_book").
// When the doc has never been saved, the website shows its built-in starter recipes.

export interface RecipeGroup { group: string; items: string[] }
export interface Recipe {
  slug: string; title: string; category: string; tags: string[];
  product: string; productSlug: string; image: string;
  prepTime: string; cookTime: string; serves: string;
  intro: string; ingredients: RecipeGroup[]; steps: string[];
  tip?: string; storage?: string | null; published: boolean;
}

export async function readRecipeBook(): Promise<Recipe[] | null> {
  const d = await readDoc('web_recipe_book');
  return Array.isArray(d?.items) ? d.items : null;
}

export async function writeRecipeBook(items: Recipe[]) {
  await writeDoc('web_recipe_book', { version: 1, items, updatedAt: new Date().toISOString() });
}
