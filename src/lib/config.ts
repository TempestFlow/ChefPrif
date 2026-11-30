// Kliento puslapių bendra konfigūracija (ND2 B-R4).
// Anksčiau demo sąlyga ir localStorage raktai buvo kartojami
// app/page.tsx, app/history/page.tsx ir app/settings/page.tsx (Shotgun Surgery).

/**
 * Demo režimas: Supabase nesukonfigūruotas, todėl duomenys saugomi
 * naršyklės localStorage. Apskaičiuojama importo metu (testai tuo remiasi).
 * API maršrutų ir lib/recipeHistory.ts sąlygos skiriasi (dar tikrina
 * SUPABASE_SERVICE_ROLE_KEY), todėl jos čia nejungiamos.
 */
export const isDemo =
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL === "https://demo.supabase.co";

/** localStorage raktai demo režimui ir preferencijų kopijai. */
export const SAVED_RECIPES_STORAGE_KEY = "savedRecipes";
export const HISTORY_STORAGE_KEY = "recipeHistory";
export const PREFERENCES_STORAGE_KEY = "userPreferences";
