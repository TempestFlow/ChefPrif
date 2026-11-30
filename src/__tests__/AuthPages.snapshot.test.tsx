// ND2 A-R4 testai: prisijungimo ir registracijos puslapių HTML snapshot'ai.
// Jie įrodo, kad bendro žymėjimo iškėlimas į komponentus (AuthLayout,
// FormField ir kt.) nepakeitė nė vieno DOM elemento, atributo ar CSS klasės.
// Snapshot'ų atnaujinti (-u) negalima: nesutapimas reiškia, kad pakeistas HTML.
import { render, screen, fireEvent } from "@testing-library/react";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: jest.fn() }),
}));

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      signInWithPassword: (...args: unknown[]) => mockSignIn(...args),
      signUp: (...args: unknown[]) => mockSignUp(...args),
    },
  },
}));

import LoginPage from "@/app/login/page";
import RegisterPage from "@/app/register/page";

beforeEach(() => {
  jest.clearAllMocks();
});

function submit(buttonName: RegExp) {
  fireEvent.submit(screen.getByRole("button", { name: buttonName }).closest("form")!);
}

describe("LoginPage snapshot'ai", () => {
  function fillLogin() {
    fireEvent.change(screen.getByLabelText(/el\. paštas/i), { target: { value: "vardas@pastas.lt" } });
    fireEvent.change(screen.getByLabelText(/slaptažodis/i), { target: { value: "Testas123!" } });
  }

  it("pradinė būsena", () => {
    const { asFragment } = render(<LoginPage />);
    expect(asFragment()).toMatchSnapshot();
  });

  it("klaida", async () => {
    mockSignIn.mockResolvedValueOnce({ error: { message: "Invalid login credentials" } });
    const { asFragment } = render(<LoginPage />);
    fillLogin();
    submit(/prisijungti/i);

    await screen.findByRole("alert");
    expect(asFragment()).toMatchSnapshot();
  });

  it("kraunama (užklausa vyksta)", async () => {
    mockSignIn.mockImplementation(() => new Promise(() => {}));
    const { asFragment } = render(<LoginPage />);
    fillLogin();
    submit(/prisijungti/i);

    await screen.findByRole("button", { name: /jungiamasi/i });
    expect(asFragment()).toMatchSnapshot();
  });
});

describe("RegisterPage snapshot'ai", () => {
  function fillRegister(password = "Testas123!", confirmPassword = password) {
    fireEvent.change(screen.getByLabelText(/el\. paštas/i), { target: { value: "vardas@pastas.lt" } });
    fireEvent.change(screen.getByLabelText(/^slaptažodis$/i), { target: { value: password } });
    fireEvent.change(screen.getByLabelText(/pakartokite/i), { target: { value: confirmPassword } });
  }

  it("pradinė būsena", () => {
    const { asFragment } = render(<RegisterPage />);
    expect(asFragment()).toMatchSnapshot();
  });

  it("kliento validacijos klaida", async () => {
    const { asFragment } = render(<RegisterPage />);
    fillRegister("Testas123!", "Kitas123!");
    submit(/registruotis/i);

    await screen.findByRole("alert");
    expect(asFragment()).toMatchSnapshot();
  });

  it("serverio klaida", async () => {
    mockSignUp.mockResolvedValueOnce({ error: { message: "User already registered" } });
    const { asFragment } = render(<RegisterPage />);
    fillRegister();
    submit(/registruotis/i);

    await screen.findByRole("alert");
    expect(asFragment()).toMatchSnapshot();
  });

  it("kraunama (užklausa vyksta)", async () => {
    mockSignUp.mockImplementation(() => new Promise(() => {}));
    const { asFragment } = render(<RegisterPage />);
    fillRegister();
    submit(/registruotis/i);

    await screen.findByRole("button", { name: /kuriama paskyra/i });
    expect(asFragment()).toMatchSnapshot();
  });

  it("sėkminga registracija", async () => {
    mockSignUp.mockResolvedValueOnce({ error: null });
    const { asFragment } = render(<RegisterPage />);
    fillRegister();
    submit(/registruotis/i);

    await screen.findByText(/patikrinkite el\. paštą/i);
    expect(asFragment()).toMatchSnapshot();
  });
});
