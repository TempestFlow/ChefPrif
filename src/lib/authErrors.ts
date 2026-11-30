// Supabase registracijos klaidų vertimas į lietuvių kalbą (ND2 A-R2).
// Anksčiau – 11 if sakinių grandinė register/page.tsx faile.

const ALREADY_REGISTERED = "Šis el. paštas jau užregistruotas.";
const INVALID_EMAIL = "Neteisingas el. pašto formatas.";
const TOO_MANY_ATTEMPTS = "Per daug bandymų. Palaukite ir bandykite vėliau.";
const WEAK_PASSWORD = "Slaptažodis per silpnas.";

// [teksto fragmentas Supabase pranešime, rodomas pranešimas].
// Tvarka svarbi: tikrinama iš eilės, laimi pirmas sutapęs fragmentas.
const AUTH_ERROR_MESSAGES: ReadonlyArray<readonly [string, string]> = [
  ["already registered", ALREADY_REGISTERED],
  ["Password should be at least", "Slaptažodis turi būti bent 6 simbolių."],
  ["Unable to validate email", INVALID_EMAIL],
  ["invalid email", INVALID_EMAIL],
  ["Too many requests", TOO_MANY_ATTEMPTS],
  ["rate limit", TOO_MANY_ATTEMPTS],
  ["not allowed", "Registracija šiuo metu išjungta."],
  ["weak password", WEAK_PASSWORD],
  ["Password", WEAK_PASSWORD],
];

export function translateAuthError(message: string): string {
  const match = AUTH_ERROR_MESSAGES.find(([fragment]) => message.includes(fragment));
  return match ? match[1] : `Registracijos klaida: ${message}`;
}
