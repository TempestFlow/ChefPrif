// Pagrindinio puslapio antraštė: logotipas, vartotojo el. paštas ir
// navigacija (Istorija, Nustatymai, Atsijungti). ND2 B-R3.
import Link from "next/link";
import { ChefHat, LogOut, History, Settings } from "lucide-react";

interface AppHeaderProps {
  userEmail: string | null;
  onLogout: () => void;
}

export default function AppHeader({ userEmail, onLogout }: AppHeaderProps) {
  return (
    <div className="mb-10">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)]/12 text-[var(--primary)]"
            aria-hidden
          >
            <ChefHat size={22} strokeWidth={2} />
          </span>
          <h1 className="font-display text-3xl font-semibold leading-none text-[var(--ink)]">
            Fridge Chef
          </h1>
        </div>
        {userEmail && (
          <div className="text-right">
            <p className="max-w-[10rem] truncate text-xs text-[var(--ink-muted)]">{userEmail}</p>
            <div className="mt-1 flex items-center justify-end gap-2.5 text-xs">
              <Link
                href="/history"
                className="inline-flex items-center gap-1 text-[var(--ink-muted)] transition-colors hover:text-[var(--primary)]"
              >
                <History size={11} aria-hidden />
                Istorija
              </Link>
              <span className="text-[var(--border)]" aria-hidden>•</span>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1 text-[var(--ink-muted)] transition-colors hover:text-[var(--primary)]"
              >
                <Settings size={11} aria-hidden />
                Nustatymai
              </Link>
              <span className="text-[var(--border)]" aria-hidden>•</span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 text-[var(--ink-muted)] transition-colors hover:text-[var(--saved)]"
              >
                <LogOut size={11} aria-hidden />
                Atsijungti
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
        Įveskite turimus ingredientus ir gaukite receptų pasiūlymus.
      </p>
    </div>
  );
}
