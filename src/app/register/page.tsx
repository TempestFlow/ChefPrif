"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import AuthLayout from "@/components/auth/AuthLayout";
import FormField from "@/components/auth/FormField";
import AuthAlert from "@/components/auth/AuthAlert";
import SubmitButton from "@/components/auth/SubmitButton";
import { translateAuthError } from "@/lib/authErrors";
import { validatePassword } from "@/lib/passwordRules";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const passwordError = validatePassword(password, confirmPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    setIsLoading(true);

    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setError(translateAuthError(error.message));
      setIsLoading(false);
      return;
    }

    setSuccess(true);
    setIsLoading(false);
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-10">
        <div className="w-full max-w-sm text-center">
          <span
            className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--secondary-soft)] text-[var(--secondary)]"
            aria-hidden
          >
            <MailCheck size={28} />
          </span>
          <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
            Patikrinkite el. paštą
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Išsiuntėme patvirtinimo nuorodą į <strong className="text-[var(--ink)]">{email}</strong>.
            Paspauskite joje esančią nuorodą, kad aktyvuotumėte paskyrą.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block text-sm font-medium text-[var(--primary)] hover:text-[var(--primary-hover)]"
          >
            ← Grįžti į prisijungimą
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AuthLayout
      subtitle="Sukurkite naują paskyrą"
      onSubmit={handleRegister}
      footerText="Jau turite paskyrą?"
      footerLinkHref="/login"
      footerLinkLabel="Prisijungti"
    >
      <FormField
        id="email"
        label="El. paštas"
        type="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
        placeholder="jusu@pastas.lt"
      />
      <FormField
        id="password"
        label="Slaptažodis"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        placeholder="••••••••"
      />
      <FormField
        id="confirmPassword"
        label="Pakartokite slaptažodį"
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        placeholder="••••••••"
      />
      <AuthAlert message={error} />
      <SubmitButton isLoading={isLoading} label="Registruotis" loadingLabel="Kuriama paskyra..." />
    </AuthLayout>
  );
}
