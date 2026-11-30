// Išsaugotų receptų logika (ND2 B-R2): įkėlimas ir išsaugojimas/pašalinimas.
// Demo režime naudojama localStorage, kitaip – API.
import { useState } from "react";
import { Recipe } from "@/types/recipe";
import { SAVED_RECIPES_STORAGE_KEY } from "@/lib/config";

const SAVE_ERROR_MESSAGE = "Nepavyko išsaugoti recepto. Bandykite dar kartą.";
const UNSAVE_ERROR_MESSAGE = "Nepavyko pašalinti recepto. Bandykite dar kartą.";

interface UseSavedRecipesOptions {
  isDemo: boolean;
  setError: (error: string | null) => void;
}

export function useSavedRecipes({ isDemo, setError }: UseSavedRecipesOptions) {
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);

  async function loadSavedRecipes() {
    if (isDemo) {
      const stored = localStorage.getItem(SAVED_RECIPES_STORAGE_KEY);
      if (stored) {
        setSavedRecipes(JSON.parse(stored));
      } else {
        setSavedRecipes([]);
      }
    } else {
      try {
        const response = await fetch("/api/recipes/saved");
        const data = await response.json();
        if (response.ok) {
          setSavedRecipes(data.recipes);
        } else {
          setError(data.error ?? "Nepavyko įkelti išsaugotų receptų.");
        }
      } catch (err) {
        setError("Nepavyko įkelti išsaugotų receptų.");
      }
    }
  }

  // Siunčia išsaugojimą / pašalinimą į serverį ir laukia atsakymo.
  // Jei serveris atmetė arba nepavyko prisijungti – grąžina ankstesnį sąrašą ir parodo klaidą.
  async function persistToggle(url: string, recipe: Recipe, previous: Recipe[], errorMessage: string) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipe }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    } catch {
      setSavedRecipes(previous);
      setError(errorMessage);
    }
  }

  // UI atnaujinamas iš karto (optimistiškai); persistToggle klaidas apdoroja pati,
  // todėl jos Promise sąmoningai nelaukiamas (void).
  function toggleSave(recipe: Recipe) {
    const isCurrentlySaved = savedRecipes.some(r => r.title === recipe.title);
    if (isCurrentlySaved) {
      const newSaved = savedRecipes.filter(r => r.title !== recipe.title);
      setSavedRecipes(newSaved);
      if (isDemo) {
        localStorage.setItem(SAVED_RECIPES_STORAGE_KEY, JSON.stringify(newSaved));
      } else {
        void persistToggle('/api/recipes/unsave', recipe, savedRecipes, UNSAVE_ERROR_MESSAGE);
      }
    } else {
      const newSaved = [...savedRecipes, recipe];
      setSavedRecipes(newSaved);
      if (isDemo) {
        localStorage.setItem(SAVED_RECIPES_STORAGE_KEY, JSON.stringify(newSaved));
      } else {
        void persistToggle('/api/recipes/save', recipe, savedRecipes, SAVE_ERROR_MESSAGE);
      }
    }
  }

  return { savedRecipes, loadSavedRecipes, toggleSave };
}
