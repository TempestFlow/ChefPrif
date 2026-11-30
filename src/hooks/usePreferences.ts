// Vartotojo alergijų ir dietų preferencijos generavimui (ND2 B-R2).
// Demo režime – iš localStorage, kitaip – iš API.
import { useState } from "react";
import { EMPTY_PREFERENCES, UserPreferences } from "@/types/preferences";
import { PREFERENCES_STORAGE_KEY } from "@/lib/config";

interface UsePreferencesOptions {
  isDemo: boolean;
}

export function usePreferences({ isDemo }: UsePreferencesOptions) {
  const [preferences, setPreferences] = useState<UserPreferences>(EMPTY_PREFERENCES);

  async function loadPreferences(accessToken: string) {
    if (isDemo) {
      try {
        const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
        if (raw) setPreferences(JSON.parse(raw) as UserPreferences);
      } catch {
        // ignoruoti
      }
      return;
    }
    try {
      const response = await fetch("/api/user/preferences", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) return;
      const data = await response.json();
      setPreferences({
        allergies: Array.isArray(data.allergies) ? data.allergies : [],
        diets: Array.isArray(data.diets) ? data.diets : [],
      });
    } catch {
      // ignoruoti — receptai vis tiek generuosis be filtrų
    }
  }

  return { preferences, loadPreferences };
}
