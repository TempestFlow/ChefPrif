// Perjungimas tarp sugeneruotų ir išsaugotų receptų („Sugeneruoti“ / „Išsaugoti“). ND2 B-R3.
import { Search, Bookmark } from "lucide-react";

interface ResultsToggleProps {
  hasRecipes: boolean;
  showSaved: boolean;
  onShowGenerated: () => void;
  onShowSaved: () => void;
}

export default function ResultsToggle({
  hasRecipes,
  showSaved,
  onShowGenerated,
  onShowSaved,
}: ResultsToggleProps) {
  const showGeneratedButton = hasRecipes || showSaved;

  return (
    <div className="mt-6 grid w-full max-w-md grid-cols-1 gap-2 sm:grid-cols-2">
      {showGeneratedButton && (
        <button
          type="button"
          onClick={onShowGenerated}
          disabled={!hasRecipes}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
            !showSaved
              ? "border-[var(--primary)]/40 bg-[var(--primary)]/8 text-[var(--primary)]"
              : "border-[var(--border)] bg-transparent text-[var(--ink)] hover:border-[var(--primary)]/30 hover:text-[var(--primary)]"
          } ${!hasRecipes ? "cursor-not-allowed opacity-50" : ""}`}
        >
          <Search size={14} aria-hidden />
          Sugeneruoti
        </button>
      )}
      <button
        type="button"
        onClick={onShowSaved}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
          showSaved
            ? "border-[var(--saved)]/40 bg-[var(--saved)]/10 text-[var(--saved)]"
            : "border-[var(--border)] bg-transparent text-[var(--ink)] hover:border-[var(--saved)]/30 hover:text-[var(--saved)]"
        } ${!showGeneratedButton ? "sm:col-span-2" : ""}`}
      >
        <Bookmark size={14} aria-hidden />
        Išsaugoti
      </button>
    </div>
  );
}
