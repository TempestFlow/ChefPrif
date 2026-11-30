// ND2 A-R2: translateAuthError unit testai.
// Ta pati lentelė kaip A-T1 charakterizacijos testuose, bet tiesiogiai
// funkcijai – be React, be formos ir be Supabase mock'ų.
import { translateAuthError } from "@/lib/authErrors";

describe("translateAuthError", () => {
  it.each([
    ["User already registered", "Šis el. paštas jau užregistruotas."],
    ["Email address already registered", "Šis el. paštas jau užregistruotas."],
    ["Password should be at least 6 characters", "Slaptažodis turi būti bent 6 simbolių."],
    ["Unable to validate email address: invalid format", "Neteisingas el. pašto formatas."],
    ["invalid email", "Neteisingas el. pašto formatas."],
    ["Too many requests", "Per daug bandymų. Palaukite ir bandykite vėliau."],
    ["rate limit exceeded", "Per daug bandymų. Palaukite ir bandykite vėliau."],
    ["Email rate limit exceeded", "Per daug bandymų. Palaukite ir bandykite vėliau."],
    ["Signups not allowed for this instance", "Registracija šiuo metu išjungta."],
    ["Operation not allowed", "Registracija šiuo metu išjungta."],
    ["weak password", "Slaptažodis per silpnas."],
    ["Password is too weak", "Slaptažodis per silpnas."],
    ["Database error saving new user", "Registracijos klaida: Database error saving new user"],
  ])("„%s“ → „%s“", (message, expected) => {
    expect(translateAuthError(message)).toBe(expected);
  });

  it("kai tinka keli fragmentai, laimi pirmas lentelėje", () => {
    // „rate limit“ lentelėje yra anksčiau nei „Password“.
    expect(translateAuthError("Password reset rate limit")).toBe(
      "Per daug bandymų. Palaukite ir bandykite vėliau."
    );
  });
});
