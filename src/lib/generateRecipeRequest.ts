// POST /api/generate-recipe pagalbinės funkcijos (ND2 A-R3, Split Phase).
// Kiekviena funkcija atsako už vieną etapą: užklausos analizę, preferencijų
// išvalymą, istorijos įrašymą ir klaidos pranešimo parinkimą.
import { Recipe } from "@/types/recipe";
import { EMPTY_PREFERENCES, UserPreferences } from "@/types/preferences";
import { resolveUserIdFromBearer, saveRecipesToHistory } from "@/lib/recipeHistory";

export interface GenerateRecipeInput {
  ingredients: unknown; // tikrinama POST etape „patikrinti“
  excludeTitles: string[];
  preferences: UserPreferences;
}

interface RawGenerateRecipeBody {
  ingredients?: unknown;
  excludeTitles?: unknown;
  preferences?: unknown;
}

/**
 * Iš JSON kūno paima ingredientus, neįtraukiamų receptų pavadinimus ir
 * preferencijas. Kūnas null laikomas neteisingu formatu (meta klaidą, kaip
 * anksčiau – TypeError), o kiti ne objektai (pvz., skaičius) duoda
 * ingredients: undefined, todėl vėliau gaunamas „Ingredientų sąrašas yra tuščias.“
 */
export function parseGenerateRecipeBody(body: unknown): GenerateRecipeInput {
  if (body === null || body === undefined) {
    throw new TypeError("Užklausos kūnas turi būti JSON reikšmė, ne null.");
  }

  const raw = body as RawGenerateRecipeBody;
  return {
    ingredients: raw.ingredients,
    excludeTitles: Array.isArray(raw.excludeTitles) ? raw.excludeTitles : [],
    preferences: sanitizePreferences(raw.preferences),
  };
}

/** Palieka tik tekstines alergijų ir dietų reikšmes; kitu atveju – tuščios preferencijos. */
export function sanitizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== "object") return EMPTY_PREFERENCES;

  const { allergies, diets } = raw as { allergies?: unknown; diets?: unknown };
  return {
    allergies: onlyStrings(allergies),
    diets: onlyStrings(diets),
  };
}

function onlyStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/**
 * REQ-7: įrašo receptus į prisijungusio vartotojo istoriją.
 * Klaida čia neturi nutraukti atsakymo – istorija yra papildoma funkcija.
 */
export async function saveHistorySafely(
  authorizationHeader: string | null,
  recipes: Recipe[]
): Promise<void> {
  try {
    const userId = await resolveUserIdFromBearer(authorizationHeader);
    if (userId) {
      await saveRecipesToHistory(userId, recipes);
    }
  } catch (historyError) {
    console.error("[generate-recipe] Istorijos įrašymo klaida:", historyError);
  }
}

/** Parenka vartotojui rodomą pranešimą: timeout atskiriamas nuo bendros klaidos. */
export function generateErrorMessage(error: unknown): string {
  const isTimeout = error instanceof Error && error.message.includes("timeout");
  return isTimeout
    ? "Užklausa užtruko per ilgai. Bandykite dar kartą."
    : "Nepavyko sugeneruoti receptų. Bandykite dar kartą.";
}
