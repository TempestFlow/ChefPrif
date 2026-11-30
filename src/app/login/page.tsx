"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import AuthLayout from "@/components/auth/AuthLayout";
import FormField from "@/components/auth/FormField";
import AuthAlert from "@/components/auth/AuthAlert";
import SubmitButton from "@/components/auth/SubmitButton";

function translateAuthError(message: string): string {
  if (message.includes("Invalid login credentials")) return "Neteisingas el. paštas arba slaptažodis.";
  if (message.includes("Email not confirmed")) return "El. paštas nepatvirtintas. Patikrinkite savo paštą.";
  if (message.includes("Too many requests")) return "Per daug bandymų. Palaukite ir bandykite vėliau.";
  if (message.includes("User not found")) return "Toks vartotojas nerastas.";
  return "Prisijungimo klaida. Bandykite dar kartą.";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(translateAuthError(error.message));
      setIsLoading(false);
      return;
    }

    router.replace("/");
  }

  return (
    <AuthLayout
      subtitle="Prisijunkite prie paskyros"
      onSubmit={handleLogin}
      footerText="Neturite paskyros?"
      footerLinkHref="/register"
      footerLinkLabel="Registruotis"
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
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
        placeholder="••••••••"
      />
      <AuthAlert message={error} />
      <SubmitButton isLoading={isLoading} label="Prisijungti" loadingLabel="Jungiamasi..." />
    </AuthLayout>
  );
}
