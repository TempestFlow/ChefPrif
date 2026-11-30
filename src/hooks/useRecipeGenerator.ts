// Receptų generavimas pagrindiniame puslapyje (ND2 B-R2): būsena ir
// koordinavimas, o smulkūs žingsniai – lib/recipeClient.ts (B-R1).
import { useRef, useState } from "react";
import { Recipe } from "@/types/recipe";
import { UserPreferences } from "@/types/preferences";
import {
  buildAuthHeaders,
  getErrorMessage,
  getRateLimitError,
  getRecipeTitles,
  isEmptyRecipeList,
  requestRecipes,
  saveHistoryLocally,
} from "@/lib/recipeClient";

const RATE_LIMIT_MS = 10000;

interface UseRecipeGeneratorOptions {
  isDemo: boolean;
  ingredients: string[];
  preferences: UserPreferences;
  getAccessToken: () => Promise<string | undefined>;
  setError: (error: string | null) => void;
  setShowSaved: (showSaved: boolean) => void;
}

export function useRecipeGenerator({
  isDemo,
  ingredients,
  preferences,
  getAccessToken,
  setError,
  setShowSaved,
}: UseRecipeGeneratorOptions) {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const lastRequestRef = useRef<number>(0);

  async function generateRecipes() {
    // 1. Paspaudimų ribos patikrinimas
    const now = Date.now();
    const rateLimitError = getRateLimitError(lastRequestRef.current, now, RATE_LIMIT_MS);
    if (rateLimitError) {
      setError(rateLimitError);
      return;
    }

    // 2–4. Užklausos pradžia
    lastRequestRef.current = now;
    setIsLoading(true);
    setError(null);

    const excludeTitles = getRecipeTitles(recipes);

    try {
      // 5. Sesija ir 6. užklausa
      const headers = buildAuthHeaders(await getAccessToken());
      const newRecipes = await requestRecipes({ ingredients, excludeTitles, preferences }, headers);

      // 7. Rezultatas
      if (isEmptyRecipeList(newRecipes)) {
        setError("Naujų receptų nerasta. Pabandykite pakeisti ingredientus.");
        return;
      }

      setRecipes(newRecipes);
      setShowSaved(false);

      // REQ-7: Demo režime istorija saugoma vietinėje saugykloje (max 10 naujausių).
      if (isDemo) {
        saveHistoryLocally(newRecipes);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Nepavyko sugeneruoti receptų."));
    } finally {
      // 8. Pabaiga
      setIsLoading(false);
    }
  }

  return { recipes, isLoading, generateRecipes };
}
