// Pagrindinis veiksmas: mygtukas „Ieškoti receptų“ ir klaidos pranešimas. ND2 B-R3.
import { Search, AlertCircle } from "lucide-react";

interface GenerateSectionProps {
  ingredientCount: number;
  isLoading: boolean;
  error: string | null;
  onGenerate: () => void;
}

export default function GenerateSection({
  ingredientCount,
  isLoading,
  error,
  onGenerate,
}: GenerateSectionProps) {
  const isDisabled = isLoading || ingredientCount === 0;

  return (
    <div className="mt-8 space-y-2">
      <button
        type="button"
        onClick={onGenerate}
        disabled={isDisabled}
        className={`inline-flex w-full max-w-md items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold transition-all ${
          isDisabled
            ? "cursor-not-allowed bg-[var(--border)] text-[var(--ink-muted)]"
            : "bg-[var(--primary)] text-white shadow-[0_4px_14px_rgba(198,107,61,0.25)] hover:bg-[var(--primary-hover)] hover:shadow-[0_6px_18px_rgba(198,107,61,0.32)] active:translate-y-px"
        }`}
      >
        {isLoading ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/70 border-t-transparent" />
            Generuojama...
          </>
        ) : (
          <>
            <Search size={16} aria-hidden />
            Ieškoti receptų
          </>
        )}
      </button>

      {error && (
        <div
          className="flex items-start gap-2 rounded-lg border border-[var(--primary)]/25 bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]"
          role="alert"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
