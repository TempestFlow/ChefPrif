// Išsaugotų receptų logika (ND2 B-R2): įkėlimas ir išsaugojimas/pašalinimas.
// Demo režime naudojama localStorage, kitaip – API.
import { useState } from "react";
import { Recipe } from "@/types/recipe";
import { SAVED_RECIPES_STORAGE_KEY } from "@/lib/config";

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

  // Pastaba: fetch be await – tyčia nekeista (žr. ND2 „Tolesni darbai“),
  // nes atsakymo laukimas ir būsenos atstatymas keistų elgseną.
  function toggleSave(recipe: Recipe) {
    const isCurrentlySaved = savedRecipes.some(r => r.title === recipe.title);
    if (isCurrentlySaved) {
      const newSaved = savedRecipes.filter(r => r.title !== recipe.title);
      setSavedRecipes(newSaved);
      if (isDemo) {
        localStorage.setItem(SAVED_RECIPES_STORAGE_KEY, JSON.stringify(newSaved));
      } else {
        fetch('/api/recipes/unsave', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipe }),
        });
      }
    } else {
      const newSaved = [...savedRecipes, recipe];
      setSavedRecipes(newSaved);
      if (isDemo) {
        localStorage.setItem(SAVED_RECIPES_STORAGE_KEY, JSON.stringify(newSaved));
      } else {
        fetch('/api/recipes/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipe }),
        });
      }
    }
  }

  return { savedRecipes, loadSavedRecipes, toggleSave };
}
