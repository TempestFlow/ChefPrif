// ND2 A-T1: charakterizacijos testai registracijos klaidų vertimui (translateAuthError)
// ir dviem iki šiol netestuotoms handleRegister taisyklėms.
// Testai užfiksuoja DABARTINĘ elgseną per vartotojo sąsają, kad po pertvarkymo
// būtų galima įrodyti, jog ji nepasikeitė.
import { render, screen, fireEvent } from "@testing-library/react";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: jest.fn() }),
}));

const mockSignUp = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      signUp: (...args: unknown[]) => mockSignUp(...args),
    },
  },
}));

import RegisterPage from "@/app/register/page";

const EMAIL = "vardas@pastas.lt";
const VALID_PASSWORD = "Testas123!";

beforeEach(() => {
  jest.clearAllMocks();
});

function submitRegistration(password: string, confirmPassword = password) {
  render(<RegisterPage />);
  fireEvent.change(screen.getByLabelText(/el\. paštas/i), { target: { value: EMAIL } });
  fireEvent.change(screen.getByLabelText(/^slaptažodis$/i), { target: { value: password } });
  fireEvent.change(screen.getByLabelText(/pakartokite/i), { target: { value: confirmPassword } });
  fireEvent.submit(screen.getByRole("button", { name: /registruotis/i }).closest("form")!);
}

describe("translateAuthError: Supabase klaidos vertimas per registracijos formą", () => {
  // 13 atvejų – tiek, koks translateAuthError CC: po vieną kiekvienai sąlygai
  // (abi || pusės atskirai) ir numatytasis.
  it.each([
    ["User already registered", "Šis el. paštas jau užregistruotas."],
    ["Email address already registered", "Šis el. paštas jau užregistruotas."],
    ["Password should be at least 6 characters", "Slaptažodis turi būti bent 6 simbolių."],
    ["Unable to validate email address: invalid format", "Neteisingas el. pašto formatas."],
    ["invalid email", "Neteisingas el. pašto formatas."],
    ["Too many requests", "Per daug bandymų. Palaukite ir bandykite vėliau."],
    ["rate limit exceeded", "Per daug bandymų. Palaukite ir bandykite vėliau."],
    // Šaka „Email rate limit“ nepasiekiama: ją anksčiau pagauna „rate limit“,
    // todėl tekstas „Viršyta el. pašto siuntimo riba“ niekada nerodomas.
    ["Email rate limit exceeded", "Per daug bandymų. Palaukite ir bandykite vėliau."],
    ["Signups not allowed for this instance", "Registracija šiuo metu išjungta."],
    ["Operation not allowed", "Registracija šiuo metu išjungta."],
    ["weak password", "Slaptažodis per silpnas."],
    ["Password is too weak", "Slaptažodis per silpnas."],
    ["Database error saving new user", "Registracijos klaida: Database error saving new user"],
  ])("„%s“ → „%s“", async (message, expectedText) => {
    mockSignUp.mockResolvedValueOnce({ error: { message } });

    submitRegistration(VALID_PASSWORD);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe(expectedText);
    expect(mockSignUp).toHaveBeenCalledWith({ email: EMAIL, password: VALID_PASSWORD });
  });
});

describe("handleRegister: anksčiau netestuotos slaptažodžio taisyklės", () => {
  it("atmeta slaptažodį, ilgesnį nei 30 simbolių", async () => {
    const tooLong = VALID_PASSWORD + "a".repeat(21); // 31 simbolis

    submitRegistration(tooLong);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Slaptažodis negali būti ilgesnis nei 30 simbolių.");
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it("leidžia lygiai 30 simbolių slaptažodį (riba)", async () => {
    const exactly30 = VALID_PASSWORD + "a".repeat(20);
    mockSignUp.mockResolvedValueOnce({ error: null });

    submitRegistration(exactly30);

    expect(await screen.findByText(/patikrinkite el\. paštą/i)).toBeInTheDocument();
    expect(mockSignUp).toHaveBeenCalledWith({ email: EMAIL, password: exactly30 });
  });

  it("atmeta slaptažodį be didžiosios raidės", async () => {
    submitRegistration("testas123!");

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Slaptažodis turi turėti bent 1 didžiąją raidę.");
    expect(mockSignUp).not.toHaveBeenCalled();
  });
});
