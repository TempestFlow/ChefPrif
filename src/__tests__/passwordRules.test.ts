// ND2 A-R4: validatePassword unit testai – kiekviena taisyklė ir jų tvarka.
import { validatePassword } from "@/lib/passwordRules";

describe("validatePassword", () => {
  it.each([
    ["nesutampa", "Testas123!", "Testas123?", "Slaptažodžiai nesutampa."],
    ["per trumpas", "Ab1!", "Ab1!", "Slaptažodis turi būti bent 6 simbolių."],
    ["ilgesnis nei 30", "Testas123!" + "a".repeat(21), "Testas123!" + "a".repeat(21), "Slaptažodis negali būti ilgesnis nei 30 simbolių."],
    ["be didžiosios raidės", "testas123!", "testas123!", "Slaptažodis turi turėti bent 1 didžiąją raidę."],
    ["be specialaus simbolio", "Testas123", "Testas123", "Slaptažodis turi turėti bent vieną specialų simbolį (pvz. !@#$%)."],
  ])("%s → klaida", (_name, password, confirmPassword, expected) => {
    expect(validatePassword(password, confirmPassword)).toBe(expected);
  });

  it.each([
    ["6 simbolių riba", "Abcde!"],
    ["30 simbolių riba", "Testas123!" + "a".repeat(20)],
    ["įprastas", "Testas123!"],
  ])("%s → null (tinkamas)", (_name, password) => {
    expect(validatePassword(password, password)).toBeNull();
  });

  it("taisyklės tikrinamos iš eilės: nesutapimas pranešamas pirmiau už ilgį", () => {
    expect(validatePassword("abc", "abd")).toBe("Slaptažodžiai nesutampa.");
  });
});
