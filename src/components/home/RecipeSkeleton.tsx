// Recepto kortelės vietos rezervavimas, kol receptai generuojami. ND2 B-R3.
export default function RecipeSkeleton() {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_2px_12px_rgba(166,124,82,0.06)]">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="skeleton h-7 w-2/3 rounded-md" />
        <div className="skeleton h-10 w-10 rounded-full" />
      </div>
      <div className="skeleton mb-5 h-4 w-1/3 rounded-md" />
      <div className="mb-5 space-y-2">
        <div className="skeleton h-3 w-full rounded-md" />
        <div className="skeleton h-3 w-5/6 rounded-md" />
        <div className="skeleton h-3 w-4/6 rounded-md" />
      </div>
      <div className="space-y-2">
        <div className="skeleton h-3 w-full rounded-md" />
        <div className="skeleton h-3 w-3/4 rounded-md" />
      </div>
    </div>
  );
}
