// Bendras prisijungimo ir registracijos puslapių karkasas (ND2 A-R4):
// logotipas, pavadinimas, paantraštė, formos kortelė ir nuoroda apačioje.
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { ChefHat } from "lucide-react";

interface AuthLayoutProps {
  subtitle: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  footerText: string;
  footerLinkHref: string;
  footerLinkLabel: string;
  children: ReactNode;
}

export default function AuthLayout({
  subtitle,
  onSubmit,
  footerText,
  footerLinkHref,
  footerLinkLabel,
  children,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span
            className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary)]/12 text-[var(--primary)]"
            aria-hidden
          >
            <ChefHat size={26} />
          </span>
          <h1 className="font-display text-3xl font-semibold text-[var(--ink)]">
            Fridge Chef
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">{subtitle}</p>
        </div>

        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_2px_12px_rgba(166,124,82,0.06)]"
        >
          {children}
        </form>

        <p className="mt-6 text-center text-sm text-[var(--ink-muted)]">
          {footerText}{" "}
          <Link
            href={footerLinkHref}
            className="font-medium text-[var(--primary)] hover:text-[var(--primary-hover)]"
          >
            {footerLinkLabel}
          </Link>
        </p>
      </div>
    </div>
  );
}
