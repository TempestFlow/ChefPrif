// Registracijos slaptažodžio taisyklės (ND2 A-R4).
// Anksčiau – penki if sakiniai tiesiai handleRegister funkcijoje.

const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 30;
const SPECIAL_CHARACTER = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/;

/**
 * Patikrina slaptažodį ir grąžina pirmos pažeistos taisyklės pranešimą
 * arba null, jei slaptažodis tinkamas. Taisyklių tvarka svarbi.
 */
export function validatePassword(password: string, confirmPassword: string): string | null {
  if (password !== confirmPassword) {
    return "Slaptažodžiai nesutampa.";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return "Slaptažodis turi būti bent 6 simbolių.";
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return "Slaptažodis negali būti ilgesnis nei 30 simbolių.";
  }
  if (password.toLowerCase() === password) {
    return "Slaptažodis turi turėti bent 1 didžiąją raidę.";
  }
  if (!SPECIAL_CHARACTER.test(password)) {
    return "Slaptažodis turi turėti bent vieną specialų simbolį (pvz. !@#$%).";
  }
  return null;
}
