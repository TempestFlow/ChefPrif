// ND2 B-T1: charakterizacijos testai pagrindiniam puslapiui (src/app/page.tsx).
// Užfiksuoja dabartinę elgseną (įskaitant tinklo užklausų adresus, turinį ir
// eiliškumą, localStorage raktus ir formatą, UI tekstus ir HTML), kad B dalies
// pertvarkymai (B-R1–B-R4) galėtų įrodyti, jog funkcionalumas nepasikeitė.
//
// Testuojamumo problema: puslapis demo režimą (isDemo) apskaičiuoja IMPORTO
// metu iš NEXT_PUBLIC_SUPABASE_URL. Testuose kintamasis nenustatytas, todėl
// įprastai importuotas Home visada veikia demo režimu. Ne demo šakoms Home
// įkeliamas izoliuotai (jest.isolateModulesAsync), prieš tai nustačius env.
import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { Recipe } from "@/types/recipe";

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

const mockGetSession = jest.fn();
const mockSignOut = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      signOut: () => mockSignOut(),
    },
  },
}));

import Home from "@/app/page";

// ---------------------------------------------------------------------------
// Duomenys ir pagalbinės funkcijos
// ---------------------------------------------------------------------------

const EMAIL = "vardas@pastas.lt";
const TOKEN = "tok-1";
const EMPTY_PREFERENCES = { allergies: [], diets: [] };

function makeRecipe(title: string): Recipe {
  return {
    title,
    servings: 2,
    ingredients: [`${title} ingredientas`],
    steps: [`${title} žingsnis`],
    missing_ingredients: [],
    estimated_calories: 300,
  };
}

const OMLETAS = makeRecipe("Omletas");
const BLYNAI = makeRecipe("Blynai");
const GENERATED = [OMLETAS, BLYNAI];

function sessionResult(accessToken: string | null = TOKEN) {
  const session: { user: { email: string }; access_token?: string } = { user: { email: EMAIL } };
  if (accessToken) session.access_token = accessToken;
  return { data: { session } };
}

type RouteHandler = (init?: RequestInit) => Promise<Response>;
let routes: Record<string, RouteHandler>;

function jsonResponse(body: unknown, ok = true): Promise<Response> {
  return Promise.resolve({ ok, status: ok ? 200 : 500, json: async () => body } as Response);
}

const mockFetch = jest.fn((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const handler = routes[String(input)];
  return handler ? handler(init) : Promise.reject(new Error(`Netikėta užklausa: ${String(input)}`));
});

function fetchCallsTo(url: string) {
  return mockFetch.mock.calls.filter(([input]) => String(input) === url);
}

function generateRequestBody(callIndex = 0) {
  return fetchCallsTo("/api/generate-recipe")[callIndex][1]?.body;
}

function expectedBody(ingredients: string[], excludeTitles: string[], preferences: unknown) {
  return JSON.stringify({ ingredients, excludeTitles, preferences });
}

async function renderHome(Component: typeof Home = Home) {
  const utils = render(<Component />);
  await screen.findByText(EMAIL); // sesija įkelta, įkėlimo efektas baigtas
  return utils;
}

function addIngredient(query: string, name: string, quantity?: string) {
  fireEvent.change(screen.getByLabelText(/įveskite ingredientą/i), { target: { value: query } });
  fireEvent.mouseDown(screen.getByText(name));
  if (quantity) {
    fireEvent.change(screen.getByLabelText("Kiekis"), { target: { value: quantity } });
  }
  fireEvent.click(screen.getByRole("button", { name: /^pridėti$/i }));
}

function clickGenerate() {
  fireEvent.click(screen.getByRole("button", { name: /ieškoti receptų/i }));
}

async function generateRecipes() {
  clickGenerate();
  await screen.findByRole("heading", { name: "Sugeneruoti receptai (2)" });
}

function saveButtonOf(title: string) {
  const card = screen.getByRole("heading", { name: title }).closest("article")!;
  return within(card).getByTestId("save-recipe");
}

function readStorage(key: string) {
  const raw = localStorage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  routes = {
    "/api/generate-recipe": () => jsonResponse({ recipes: GENERATED }),
    "/api/recipes/saved": () => jsonResponse({ recipes: [] }),
    "/api/user/preferences": () => jsonResponse(EMPTY_PREFERENCES),
    "/api/recipes/save": () => jsonResponse({ success: true }),
    "/api/recipes/unsave": () => jsonResponse({ success: true }),
  };
  global.fetch = mockFetch as unknown as typeof fetch;
  mockGetSession.mockResolvedValue(sessionResult());
  mockSignOut.mockResolvedValue({ error: null });
});

afterEach(() => {
  jest.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Demo režimas (NEXT_PUBLIC_SUPABASE_URL nenustatytas)
// ---------------------------------------------------------------------------

describe("Ingredientai", () => {
  it("pašalina vieną ingredientą", async () => {
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    addIngredient("Pomid", "Pomidoras");

    fireEvent.click(screen.getByLabelText("Pašalinti Sviestas - pasirinktinis kiekis"));

    expect(screen.queryByText("Sviestas - pasirinktinis kiekis")).not.toBeInTheDocument();
    expect(screen.getByText("Pomidoras - pasirinktinis kiekis")).toBeInTheDocument();
    expect(screen.getByText("Pridėti ingredientai (1)")).toBeInTheDocument();
  });

  it("pašalina visus ingredientus", async () => {
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    addIngredient("Pomid", "Pomidoras");

    fireEvent.click(screen.getByRole("button", { name: "Pašalinti visus ingredientus" }));

    expect(screen.getByText("Kol kas nepridėta jokių ingredientų.")).toBeInTheDocument();
    expect(screen.getByText("Pridėti ingredientai (0)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ieškoti receptų/i })).not.toBeInTheDocument();
  });

  it("redaguoja ingredientą ir pakeičia jį nauju", async () => {
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    addIngredient("Pomid", "Pomidoras");

    fireEvent.click(screen.getByRole("button", { name: "Sviestas - pasirinktinis kiekis" }));
    fireEvent.change(screen.getByLabelText("Kiekis"), { target: { value: "200" } });
    fireEvent.click(screen.getByRole("button", { name: "Pakeisti ingredientą" }));

    expect(screen.queryByText("Sviestas - pasirinktinis kiekis")).not.toBeInTheDocument();
    // Ingredientų mygtukai (be „Pašalinti …“ mygtukų, kurių aria-label taip pat turi „ - “).
    const chips = screen.getAllByRole("button", { name: /^\S+ - / }).map((b) => b.textContent);
    expect(chips).toEqual(["Sviestas - 200 g", "Pomidoras - pasirinktinis kiekis"]);
    expect(screen.getByRole("button", { name: /^pridėti$/i })).toBeInTheDocument();
  });
});

describe("Paspaudimų riba (10 s)", () => {
  it("antras paspaudimas per 10 s rodo klaidą ir užklausos nesiunčia", async () => {
    const nowSpy = jest.spyOn(Date, "now").mockReturnValue(100_000);
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    await generateRecipes();

    nowSpy.mockReturnValue(103_500);
    clickGenerate();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Per dažnai spaudžiate mygtuką. Palaukite dar 7 sek."
    );
    expect(screen.getByRole("alert").textContent).toBe(
      "Per dažnai spaudžiate mygtuką. Palaukite dar 7 sek."
    );
    expect(fetchCallsTo("/api/generate-recipe")).toHaveLength(1);
  });

  it("praėjus 10 s leidžiama nauja užklausa", async () => {
    const nowSpy = jest.spyOn(Date, "now").mockReturnValue(100_000);
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    await generateRecipes();

    nowSpy.mockReturnValue(110_000);
    clickGenerate();

    await waitFor(() => expect(fetchCallsTo("/api/generate-recipe")).toHaveLength(2));
  });

  it("pirmas paspaudimas leidžiamas net kai Date.now() < 10 000 (dar nebuvo užklausų)", async () => {
    jest.spyOn(Date, "now").mockReturnValue(5_000);
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    expect(fetchCallsTo("/api/generate-recipe")).toHaveLength(1);
  });
});

describe("Generavimo užklausa", () => {
  it("kai sesija turi access_token, siunčia Authorization: Bearer <token>", async () => {
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    expect(mockFetch).toHaveBeenCalledWith("/api/generate-recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` },
      body: expectedBody(["Sviestas - pasirinktinis kiekis"], [], EMPTY_PREFERENCES),
    });
  });

  it("be tokeno siunčia tik Content-Type antraštę", async () => {
    mockGetSession.mockResolvedValue(sessionResult(null));
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    expect(mockFetch).toHaveBeenCalledWith("/api/generate-recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: expectedBody(["Sviestas - pasirinktinis kiekis"], [], EMPTY_PREFERENCES),
    });
  });

  it("antrą kartą excludeTitles yra ankstesnių receptų pavadinimai", async () => {
    const nowSpy = jest.spyOn(Date, "now").mockReturnValue(100_000);
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    await generateRecipes();

    nowSpy.mockReturnValue(120_000);
    clickGenerate();
    await waitFor(() => expect(fetchCallsTo("/api/generate-recipe")).toHaveLength(2));

    expect(generateRequestBody(0)).toBe(
      expectedBody(["Sviestas - pasirinktinis kiekis"], [], EMPTY_PREFERENCES)
    );
    expect(generateRequestBody(1)).toBe(
      expectedBody(["Sviestas - pasirinktinis kiekis"], ["Omletas", "Blynai"], EMPTY_PREFERENCES)
    );
  });

  it("tuščias receptų sąrašas → „Naujų receptų nerasta…“", async () => {
    routes["/api/generate-recipe"] = () => jsonResponse({ recipes: [] });
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    clickGenerate();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Naujų receptų nerasta. Pabandykite pakeisti ingredientus."
    );
    expect(screen.queryByRole("heading", { name: /sugeneruoti receptai/i })).not.toBeInTheDocument();
  });

  it("atsakyme nėra recipes → „Naujų receptų nerasta…“", async () => {
    routes["/api/generate-recipe"] = () => jsonResponse({});
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    clickGenerate();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Naujų receptų nerasta. Pabandykite pakeisti ingredientus."
    );
  });

  it.each([
    ["ne ok su error", { error: "Serverio klaida" }, "Serverio klaida"],
    ["ne ok be error", {}, "Nepavyko sugeneruoti receptų."],
  ])("%s → rodomas „%s“ tekstas", async (_name, body, expectedText) => {
    routes["/api/generate-recipe"] = () => jsonResponse(body, false);
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    clickGenerate();

    expect((await screen.findByRole("alert")).textContent).toBe(expectedText);
  });

  it.each([
    ["Error", new Error("Tinklo klaida"), "Tinklo klaida"],
    ["ne Error reikšme", "x", "Nepavyko sugeneruoti receptų."],
  ])("fetch atmetimas su %s → rodomas „%s“ tekstas", async (_name, reason, expectedText) => {
    routes["/api/generate-recipe"] = () => Promise.reject(reason);
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    clickGenerate();

    expect((await screen.findByRole("alert")).textContent).toBe(expectedText);
    expect(screen.getByRole("button", { name: /ieškoti receptų/i })).not.toBeDisabled();
  });
});

describe("Mygtukas „Išsaugoti“ (demo)", () => {
  it("rodo receptus iš localStorage['savedRecipes']", async () => {
    localStorage.setItem("savedRecipes", JSON.stringify([OMLETAS]));
    await renderHome();

    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

    expect(await screen.findByRole("heading", { name: "Išsaugoti receptai (1)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Omletas" })).toBeInTheDocument();
    expect(fetchCallsTo("/api/recipes/saved")).toHaveLength(0);
  });

  it("kai išsaugotų nėra, rodo „Dar neturite išsaugotų receptų“", async () => {
    await renderHome();

    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

    expect(await screen.findByText("Dar neturite išsaugotų receptų")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Išsaugoti receptai (0)" })).toBeInTheDocument();
  });

  it("mygtukas „Sugeneruoti“ grąžina iš išsaugotų į sugeneruotus", async () => {
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    await generateRecipes();

    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));
    await screen.findByRole("heading", { name: "Išsaugoti receptai (0)" });
    fireEvent.click(screen.getByRole("button", { name: "Sugeneruoti" }));

    expect(await screen.findByRole("heading", { name: "Sugeneruoti receptai (2)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Omletas" })).toBeInTheDocument();
  });
});

describe("Recepto išsaugojimas ir pašalinimas (demo)", () => {
  it("širdelė įrašo ir pašalina receptą localStorage['savedRecipes']", async () => {
    await renderHome();
    addIngredient("Sviest", "Sviestas");
    await generateRecipes();

    fireEvent.click(saveButtonOf("Omletas"));
    expect(readStorage("savedRecipes")).toEqual([OMLETAS]);

    fireEvent.click(saveButtonOf("Blynai"));
    expect(readStorage("savedRecipes")).toEqual([OMLETAS, BLYNAI]);

    fireEvent.click(saveButtonOf("Omletas"));
    expect(readStorage("savedRecipes")).toEqual([BLYNAI]);

    expect(fetchCallsTo("/api/recipes/save")).toHaveLength(0);
    expect(fetchCallsTo("/api/recipes/unsave")).toHaveLength(0);
  });
});

describe("Preferencijos (demo)", () => {
  it("imamos iš localStorage['userPreferences'] ir siunčiamos generavimui", async () => {
    const preferences = { allergies: ["Riešutai"], diets: ["Veganiška"] };
    localStorage.setItem("userPreferences", JSON.stringify(preferences));
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    expect(generateRequestBody()).toBe(expectedBody(["Sviestas - pasirinktinis kiekis"], [], preferences));
    expect(fetchCallsTo("/api/user/preferences")).toHaveLength(0);
  });

  it("sugadintas JSON ignoruojamas – generuojama su tuščiomis preferencijomis", async () => {
    localStorage.setItem("userPreferences", "{sugadinta");
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    expect(generateRequestBody()).toBe(expectedBody(["Sviestas - pasirinktinis kiekis"], [], EMPTY_PREFERENCES));
  });
});

describe("Istorija (demo)", () => {
  it("nauji receptai įrašomi į localStorage['recipeHistory'] pirmi, paliekama ne daugiau 10", async () => {
    const existing = Array.from({ length: 9 }, (_, i) => ({
      id: `senas-${i}`,
      title: `Senas ${i}`,
      recipe: makeRecipe(`Senas ${i}`),
      createdAt: "2026-01-01T00:00:00.000Z",
    }));
    localStorage.setItem("recipeHistory", JSON.stringify(existing));
    jest.spyOn(Date, "now").mockReturnValue(123_456);
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    const history = readStorage("recipeHistory");
    expect(history).toHaveLength(10);
    expect(history[0]).toEqual({
      id: "123456-Omletas",
      title: "Omletas",
      recipe: OMLETAS,
      createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
    });
    expect(history[1].id).toBe("123456-Blynai");
    expect(history[1].createdAt).toBe(history[0].createdAt);
    expect(history.slice(2)).toEqual(existing.slice(0, 8));
  });

  it("sugadintas istorijos JSON ignoruojamas – receptai vis tiek rodomi", async () => {
    localStorage.setItem("recipeHistory", "{sugadinta");
    await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    expect(localStorage.getItem("recipeHistory")).toBe("{sugadinta");
    expect(screen.getByRole("heading", { name: "Omletas" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("Sesija", () => {
  it("be sesijos kviečiamas router.replace('/login')", async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });
    render(<Home />);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/login"));
    expect(screen.queryByText(EMAIL)).not.toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("„Atsijungti“ kviečia supabase.auth.signOut() ir router.push('/login')", async () => {
    await renderHome();

    fireEvent.click(screen.getByRole("button", { name: "Atsijungti" }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/login"));
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});

describe("Snapshot'ai (HTML turi likti identiškas)", () => {
  it("pradinis vaizdas", async () => {
    const { asFragment } = await renderHome();
    expect(asFragment()).toMatchSnapshot();
  });

  it("su ingredientais", async () => {
    const { asFragment } = await renderHome();
    addIngredient("Sviest", "Sviestas", "200");
    addIngredient("Pomid", "Pomidoras");
    expect(asFragment()).toMatchSnapshot();
  });

  it("kraunama (fetch dar neatsakė)", async () => {
    routes["/api/generate-recipe"] = () => new Promise<Response>(() => {});
    const { asFragment } = await renderHome();
    addIngredient("Sviest", "Sviestas");

    clickGenerate();

    await screen.findByRole("heading", { name: "Generuojami receptai..." });
    expect(asFragment()).toMatchSnapshot();
  });

  it("sugeneruoti receptai", async () => {
    localStorage.setItem("savedRecipes", JSON.stringify([BLYNAI]));
    const { asFragment } = await renderHome();
    addIngredient("Sviest", "Sviestas");

    await generateRecipes();

    expect(asFragment()).toMatchSnapshot();
  });

  it("tuščias išsaugotų sąrašas", async () => {
    const { asFragment } = await renderHome();

    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

    await screen.findByText("Dar neturite išsaugotų receptų");
    expect(asFragment()).toMatchSnapshot();
  });
});

// ---------------------------------------------------------------------------
// Ne demo režimas (NEXT_PUBLIC_SUPABASE_URL nustatytas prieš importą)
// ---------------------------------------------------------------------------

describe("Ne demo režimas", () => {
  let NonDemoHome: typeof Home;

  beforeAll(async () => {
    const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
    await jest.isolateModulesAsync(async () => {
      // Izoliuotame modulių registre React būtų įkeltas antrą kartą, o hooks
      // veikia tik su ta pačia React kopija, kurią naudoja render(). Todėl
      // izoliuotam moduliui paduodama ta pati React kopija.
      jest.doMock("react", () => React);
      ({ default: NonDemoHome } = await import("@/app/page"));
    });
    // isDemo jau apskaičiuotas importo metu – aplinką galima atstatyti.
    if (previousUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    }
  });

  it("įkėlimas: vienas getSession(), tada /api/recipes/saved, tada /api/user/preferences su Authorization", async () => {
    await renderHome(NonDemoHome);

    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    expect(mockGetSession).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenNthCalledWith(1, "/api/recipes/saved");
    expect(mockFetch).toHaveBeenNthCalledWith(2, "/api/user/preferences", {
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
  });

  describe("Mygtukas „Išsaugoti“", () => {
    it("ok → rodo receptus iš /api/recipes/saved", async () => {
      await renderHome(NonDemoHome);
      routes["/api/recipes/saved"] = () => jsonResponse({ recipes: [BLYNAI] });

      fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

      expect(await screen.findByRole("heading", { name: "Išsaugoti receptai (1)" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Blynai" })).toBeInTheDocument();
      expect(fetchCallsTo("/api/recipes/saved")).toHaveLength(2); // įkeliant ir paspaudus
    });

    it.each([
      ["ne ok su error", () => jsonResponse({ error: "Serverio klaida" }, false), "Serverio klaida"],
      ["ne ok be error", () => jsonResponse({}, false), "Nepavyko įkelti išsaugotų receptų."],
      ["išimtis", () => Promise.reject(new Error("tinklas")), "Nepavyko įkelti išsaugotų receptų."],
    ])("%s → klaida „%s“ (matoma, kai yra ingredientų)", async (_name, handler, expectedText) => {
      await renderHome(NonDemoHome);
      addIngredient("Sviest", "Sviestas");
      routes["/api/recipes/saved"] = handler;

      fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

      await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(expectedText));
    });

    it("klaida nerodoma, kai nėra ingredientų (klaidos blokas yra generavimo sekcijoje)", async () => {
      await renderHome(NonDemoHome);
      routes["/api/recipes/saved"] = () => jsonResponse({ error: "Serverio klaida" }, false);

      fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

      await screen.findByText("Dar neturite išsaugotų receptų");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  it("širdelė siunčia /api/recipes/save ir /api/recipes/unsave, localStorage neliečiamas", async () => {
    await renderHome(NonDemoHome);
    addIngredient("Sviest", "Sviestas");
    await generateRecipes();

    fireEvent.click(saveButtonOf("Omletas"));
    expect(mockFetch).toHaveBeenLastCalledWith("/api/recipes/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipe: OMLETAS }),
    });

    fireEvent.click(saveButtonOf("Omletas"));
    expect(mockFetch).toHaveBeenLastCalledWith("/api/recipes/unsave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipe: OMLETAS }),
    });

    expect(localStorage.getItem("savedRecipes")).toBeNull();
    expect(localStorage.getItem("recipeHistory")).toBeNull();
  });

  describe("Preferencijos iš /api/user/preferences", () => {
    it("gautos preferencijos patenka į generavimo užklausą", async () => {
      const preferences = { allergies: ["Pienas"], diets: ["Veganiška"] };
      routes["/api/user/preferences"] = () => jsonResponse(preferences);
      await renderHome(NonDemoHome);
      await waitFor(() => expect(fetchCallsTo("/api/user/preferences")).toHaveLength(1));
      addIngredient("Sviest", "Sviestas");

      await generateRecipes();

      expect(generateRequestBody()).toBe(expectedBody(["Sviestas - pasirinktinis kiekis"], [], preferences));
    });

    it.each([
      ["ne ok", () => jsonResponse({ allergies: ["Pienas"], diets: [] }, false)],
      ["išimtis", () => Promise.reject(new Error("tinklas"))],
      ["ne masyvai", () => jsonResponse({ allergies: "Pienas", diets: null })],
    ])("%s → generuojama su tuščiomis preferencijomis", async (_name, handler) => {
      routes["/api/user/preferences"] = handler;
      await renderHome(NonDemoHome);
      await waitFor(() => expect(fetchCallsTo("/api/user/preferences")).toHaveLength(1));
      addIngredient("Sviest", "Sviestas");

      await generateRecipes();

      expect(generateRequestBody()).toBe(expectedBody(["Sviestas - pasirinktinis kiekis"], [], EMPTY_PREFERENCES));
    });
  });
});
