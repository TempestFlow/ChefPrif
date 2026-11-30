"use client";

import { useState } from "react";
import IngredientInput from "@/components/IngredientInput";
import IngredientList from "@/components/IngredientList";
import AppHeader from "@/components/home/AppHeader";
import GenerateSection from "@/components/home/GenerateSection";
import ResultsToggle from "@/components/home/ResultsToggle";
import RecipeResults from "@/components/home/RecipeResults";
import { useSession } from "@/hooks/useSession";
import { useSavedRecipes } from "@/hooks/useSavedRecipes";
import { usePreferences } from "@/hooks/usePreferences";
import { useRecipeGenerator } from "@/hooks/useRecipeGenerator";

const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL === 'https://demo.supabase.co';

export default function Home() {
  // Būsenos, kurias keičia keli handler'iai, laikomos čia ir perduodamos hooks.
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [editingIngredient, setEditingIngredient] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSaved, setShowSaved] = useState(false);

  const { savedRecipes, loadSavedRecipes, toggleSave } = useSavedRecipes({ isDemo, setError });
  const { preferences, loadPreferences } = usePreferences({ isDemo });
  // Įkeliant: vienas getSession(), tada išsaugoti receptai ir preferencijos.
  // void – rezultato sąmoningai nelaukiama: abi funkcijos pačios atnaujina
  // būseną, o tinklo klaidas apdoroja viduje.
  const { userEmail, logout, getAccessToken } = useSession((accessToken) => {
    void loadSavedRecipes();
    void loadPreferences(accessToken);
  });
  const { recipes, isLoading, generateRecipes } = useRecipeGenerator({
    isDemo,
    ingredients,
    preferences,
    getAccessToken,
    setError,
    setShowSaved,
  });

  function handleAddIngredient(ingredient: string) {
    setIngredients((prev) => [...prev, ingredient]);
  }

  function handleRemoveIngredient(ingredient: string) {
    setIngredients((prev) => prev.filter((i) => i !== ingredient));
  }

  function handleRemoveAllIngredients() {
    setIngredients([]);
  }

  function handleEditIngredient(ingredient: string) {
    setEditingIngredient(ingredient);
  }

  function handleReplaceIngredient(oldIngredient: string, newIngredient: string) {
    setIngredients((prev) => prev.map((i) => (i === oldIngredient ? newIngredient : i)));
    setEditingIngredient(null);
  }

  async function handleShowSavedRecipes() {
    setError(null);
    await loadSavedRecipes();
    setShowSaved(true);
  }

  const hasRecipes = recipes !== null;
  const hasContent = hasRecipes || showSaved || isLoading;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <div
        className={`flex min-h-screen ${
          hasContent
            ? "flex-col lg:flex-row items-start"
            : "items-start justify-center"
        }`}
      >
        {/* Kairė pusė — ingredientai */}
        <main
          className={`px-5 py-10 sm:px-8 ${
            hasContent
              ? "w-full lg:w-96 xl:w-[26rem] lg:min-h-screen lg:border-r border-[var(--border)] shrink-0"
              : "w-full max-w-2xl"
          }`}
        >
          <AppHeader userEmail={userEmail} onLogout={logout} />

          {/* Ingredientų įvedimas (REQ-1) */}
          <section className="mb-8">
            <h2 className="font-display mb-4 text-xl font-semibold text-[var(--ink)]">
              Mano ingredientai
            </h2>
            <IngredientInput
              onAdd={handleAddIngredient}
              addedIngredients={ingredients}
              editingIngredient={editingIngredient}
              onReplace={handleReplaceIngredient}
            />
          </section>

          {/* Pridėtų ingredientų sąrašas */}
          <section>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Pridėti ingredientai ({ingredients.length})
            </h2>
            <IngredientList
              ingredients={ingredients}
              onRemove={handleRemoveIngredient}
              onRemoveAll={handleRemoveAllIngredients}
              onEdit={handleEditIngredient}
            />
          </section>

          {ingredients.length > 0 && (
            <GenerateSection
              ingredientCount={ingredients.length}
              isLoading={isLoading}
              error={error}
              onGenerate={generateRecipes}
            />
          )}

          <ResultsToggle
            hasRecipes={hasRecipes}
            showSaved={showSaved}
            onShowGenerated={() => setShowSaved(false)}
            onShowSaved={handleShowSavedRecipes}
          />
        </main>

        {/* Dešinė pusė — receptai (kai sugeneruota, įkeliama arba išsaugoti) */}
        {hasContent && (
          <RecipeResults
            isLoading={isLoading}
            showSaved={showSaved}
            recipes={recipes}
            savedRecipes={savedRecipes}
            onToggleSave={toggleSave}
          />
        )}
      </div>
    </div>
  );
}
