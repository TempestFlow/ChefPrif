// Tuščio išsaugotų receptų sąrašo vaizdas. ND2 B-R3.
import { BookmarkPlus } from "lucide-react";

export default function EmptySaved() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/40 px-6 py-16 text-center">
      <span
        className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--saved)]/10 text-[var(--saved)]"
        aria-hidden
      >
        <BookmarkPlus size={22} />
      </span>
      <p className="font-display text-lg font-semibold text-[var(--ink)]">
        Dar neturite išsaugotų receptų
      </p>
      <p className="mt-1 max-w-sm text-sm text-[var(--ink-muted)]">
        Sugeneravę receptą, paspauskite širdelę, kad jį išsaugotumėte į savo kolekciją.
      </p>
    </div>
  );
}
