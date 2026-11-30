// Dešinė puslapio pusė: antraštė, kraunamų receptų skeletai, tuščias
// išsaugotų vaizdas arba receptų tinklelis. ND2 B-R3.
import RecipeCard from "@/components/RecipeCard";
import RecipeSkeleton from "@/components/home/RecipeSkeleton";
import EmptySaved from "@/components/home/EmptySaved";
import { Recipe } from "@/types/recipe";

interface RecipeResultsProps {
  isLoading: boolean;
  showSaved: boolean;
  recipes: Recipe[] | null;
  savedRecipes: Recipe[];
  onToggleSave: (recipe: Recipe) => void;
}

function getHeading(isLoading: boolean, showSaved: boolean, savedCount: number, recipes: Recipe[] | null) {
  if (isLoading) return "Generuojami receptai...";
  if (showSaved) return `Išsaugoti receptai (${savedCount})`;
  return `Sugeneruoti receptai (${recipes?.length || 0})`;
}

export default function RecipeResults({
  isLoading,
  showSaved,
  recipes,
  savedRecipes,
  onToggleSave,
}: RecipeResultsProps) {
  const displayedRecipes = showSaved ? savedRecipes : recipes;
  const showSavedEmpty = showSaved && savedRecipes.length === 0 && !isLoading;

  return (
    <section className="flex-1 px-5 py-10 sm:px-8">
      <h2 className="font-display mb-6 text-2xl font-semibold text-[var(--ink)]">
        {getHeading(isLoading, showSaved, savedRecipes.length, recipes)}
      </h2>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {[0, 1, 2].map((i) => (
            <RecipeSkeleton key={i} />
          ))}
        </div>
      ) : showSavedEmpty ? (
        <EmptySaved />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {displayedRecipes?.map((recipe, index) => (
            <RecipeCard
              key={index}
              recipe={recipe}
              isSaved={savedRecipes.some(r => r.title === recipe.title)}
              onToggleSave={() => onToggleSave(recipe)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
