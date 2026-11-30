// Pagrindinio puslapio receptų generavimo pagalbinės funkcijos (ND2 B-R1).
// Be React: kiekviena funkcija daro vieną dalyką ir testuojama atskirai.
import { Recipe } from "@/types/recipe";
import { UserPreferences } from "@/types/preferences";
import { MAX_HISTORY_PER_USER, RecipeHistoryEntry } from "@/types/recipeHistory";
import { HISTORY_STORAGE_KEY } from "@/lib/config";

export interface GenerateRecipesPayload {
  ingredients: string[];
  excludeTitles: string[];
  preferences: UserPreferences;
}

/**
 * Grąžina klaidos pranešimą, jei nuo paskutinės užklausos praėjo mažiau nei
 * limitMs, kitaip null. lastRequestAt === 0 reiškia, kad užklausų dar nebuvo.
 */
export function getRateLimitError(lastRequestAt: number, now: number, limitMs: number): string | null {
  if (lastRequestAt === 0) return null;

  const elapsed = now - lastRequestAt;
  if (elapsed >= limitMs) return null;

  const remaining = Math.ceil((limitMs - elapsed) / 1000);
  return `Per dažnai spaudžiate mygtuką. Palaukite dar ${remaining} sek.`;
}

/** Ankstesnių receptų pavadinimai, kad AI jų nekartotų. */
export function getRecipeTitles(recipes: Recipe[] | null): string[] {
  return recipes ? recipes.map((r) => r.title) : [];
}

/** Antraštės generavimo užklausai; Authorization – tik kai yra tokenas. */
export function buildAuthHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

/** Siunčia generavimo užklausą; kai atsakymas ne ok, meta klaidą su serverio pranešimu. */
export async function requestRecipes(
  payload: GenerateRecipesPayload,
  headers: Record<string, string>
): Promise<Recipe[]> {
  const response = await fetch("/api/generate-recipe", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? "Nepavyko sugeneruoti receptų.");
  }

  return data.recipes;
}

export function isEmptyRecipeList(recipes: Recipe[] | null | undefined): boolean {
  return !recipes || recipes.length === 0;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/**
 * REQ-7: demo režime istorija saugoma vietinėje saugykloje – nauji įrašai
 * pirmi, ne daugiau MAX_HISTORY_PER_USER. Klaidos ignoruojamos, nes istorija
 * yra papildoma funkcija.
 */
export function saveHistoryLocally(recipes: Recipe[]): void {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    const existing: RecipeHistoryEntry[] = raw ? JSON.parse(raw) : [];
    const createdAt = new Date().toISOString();
    const newEntries: RecipeHistoryEntry[] = recipes.map((recipe) => ({
      id: `${Date.now()}-${recipe.title}`,
      title: recipe.title,
      recipe,
      createdAt,
    }));
    const combined = [...newEntries, ...existing].slice(0, MAX_HISTORY_PER_USER);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(combined));
  } catch {
    // ignoruoti — istorija yra papildoma funkcija
  }
}
