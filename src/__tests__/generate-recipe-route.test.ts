/**
 * @jest-environment node
 */
// ND2 A-T2: charakterizacijos testai POST /api/generate-recipe maršrutui.
// OpenAI (generateRecipes) ir istorija (recipeHistory) pakeičiami mock'ais,
// todėl testuojama tik maršruto logika: užklausos analizė, validacija,
// istorijos įrašymas ir klaidų atsakymai.
import { NextRequest } from "next/server";

jest.mock("@/lib/generateRecipes", () => ({
  generateRecipes: jest.fn(),
}));
jest.mock("@/lib/recipeHistory", () => ({
  resolveUserIdFromBearer: jest.fn(),
  saveRecipesToHistory: jest.fn(),
}));

import { POST } from "@/app/api/generate-recipe/route";
import { generateRecipes } from "@/lib/generateRecipes";
import { resolveUserIdFromBearer, saveRecipesToHistory } from "@/lib/recipeHistory";
import { Recipe } from "@/types/recipe";

const mockGenerateRecipes = generateRecipes as jest.MockedFunction<typeof generateRecipes>;
const mockResolveUserId = resolveUserIdFromBearer as jest.MockedFunction<typeof resolveUserIdFromBearer>;
const mockSaveHistory = saveRecipesToHistory as jest.MockedFunction<typeof saveRecipesToHistory>;

const INVALID_FORMAT = { error: "Neteisingas užklausos formatas." };
const EMPTY_INGREDIENTS = { error: "Ingredientų sąrašas yra tuščias." };
const EMPTY_PREFERENCES = { allergies: [], diets: [] };

const sampleRecipes: Recipe[] = [
  {
    title: "Omletas",
    servings: 2,
    ingredients: ["2 kiaušiniai"],
    steps: ["Išplakti", "Kepti"],
    missing_ingredients: [],
    estimated_calories: 200,
  },
];

function makeRequest(body: string, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost/api/generate-recipe", {
    method: "POST",
    body,
    headers,
  });
}

function jsonRequest(body: unknown, headers: Record<string, string> = {}) {
  return makeRequest(JSON.stringify(body), { "Content-Type": "application/json", ...headers });
}

let consoleErrorSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  mockGenerateRecipes.mockResolvedValue(sampleRecipes);
  mockResolveUserId.mockResolvedValue(null);
  mockSaveHistory.mockResolvedValue(undefined);
  consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  consoleErrorSpy.mockRestore();
});

describe("Užklausos formatas", () => {
  it("ne JSON kūnas → 400 „Neteisingas užklausos formatas.“", async () => {
    const response = await POST(makeRequest("{blogas"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(INVALID_FORMAT);
    expect(mockGenerateRecipes).not.toHaveBeenCalled();
  });

  it("kūnas null → 400 „Neteisingas užklausos formatas.“ (TypeError try bloke)", async () => {
    const response = await POST(makeRequest("null"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(INVALID_FORMAT);
    expect(mockGenerateRecipes).not.toHaveBeenCalled();
  });

  it("kūnas skaičius 5 → 400 „Ingredientų sąrašas yra tuščias.“", async () => {
    const response = await POST(makeRequest("5"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(EMPTY_INGREDIENTS);
    expect(mockGenerateRecipes).not.toHaveBeenCalled();
  });
});

describe("Ingredientų validacija", () => {
  it.each([
    ["nėra ingredientų", {}],
    ["tuščias masyvas", { ingredients: [] }],
    ["tekstas vietoj masyvo", { ingredients: "pomidorai" }],
  ])("%s → 400 „Ingredientų sąrašas yra tuščias.“, generateRecipes nekviečiamas", async (_name, body) => {
    const response = await POST(jsonRequest(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(EMPTY_INGREDIENTS);
    expect(mockGenerateRecipes).not.toHaveBeenCalled();
  });
});

describe("excludeTitles", () => {
  it.each([
    ["nėra", undefined],
    ["tekstas", "Omletas"],
    ["objektas", { title: "Omletas" }],
  ])("ne masyvas (%s) → perduodamas []", async (_name, excludeTitles) => {
    await POST(jsonRequest({ ingredients: ["Kiaušiniai"], excludeTitles }));

    expect(mockGenerateRecipes).toHaveBeenCalledWith(["Kiaušiniai"], [], EMPTY_PREFERENCES);
  });

  it("masyvas perduodamas toks, koks yra", async () => {
    await POST(jsonRequest({ ingredients: ["Kiaušiniai"], excludeTitles: ["Omletas", 7] }));

    expect(mockGenerateRecipes).toHaveBeenCalledWith(["Kiaušiniai"], ["Omletas", 7], EMPTY_PREFERENCES);
  });
});

describe("Preferencijos", () => {
  it.each([
    [
      { allergies: ["laktozė", 5, null], diets: "veganiška" },
      { allergies: ["laktozė"], diets: [] },
    ],
    [
      { allergies: "riešutai", diets: ["veganiška", 1] },
      { allergies: [], diets: ["veganiška"] },
    ],
  ])("iš masyvų paliekami tik tekstai, ne masyvas virsta []: %j → %j", async (preferences, expected) => {
    await POST(jsonRequest({ ingredients: ["Kiaušiniai"], preferences }));

    expect(mockGenerateRecipes).toHaveBeenCalledWith(["Kiaušiniai"], [], expected);
  });

  it.each([
    ["nėra", undefined],
    ["tekstas", "veganiška"],
    ["null", null],
  ])("kai preferencijų %s → { allergies: [], diets: [] }", async (_name, preferences) => {
    await POST(jsonRequest({ ingredients: ["Kiaušiniai"], preferences }));

    expect(mockGenerateRecipes).toHaveBeenCalledWith(["Kiaušiniai"], [], EMPTY_PREFERENCES);
  });
});

describe("Sėkmingas generavimas", () => {
  it("grąžina 200 ir { recipes }, generateRecipes kviečiamas su (ingredients, excludeTitles, preferences)", async () => {
    const preferences = { allergies: ["riešutai"], diets: ["veganiška"] };

    const response = await POST(
      jsonRequest({ ingredients: ["Pomidoras", "Sūris"], excludeTitles: ["Salotos"], preferences })
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ recipes: sampleRecipes });
    expect(mockGenerateRecipes).toHaveBeenCalledTimes(1);
    expect(mockGenerateRecipes).toHaveBeenCalledWith(["Pomidoras", "Sūris"], ["Salotos"], preferences);
  });
});

describe("Authorization antraštė ir istorija", () => {
  it("resolveUserIdFromBearer kviečiamas su antraštės reikšme", async () => {
    await POST(jsonRequest({ ingredients: ["Kiaušiniai"] }, { Authorization: "Bearer token-123" }));

    expect(mockResolveUserId).toHaveBeenCalledWith("Bearer token-123");
  });

  it("be antraštės resolveUserIdFromBearer kviečiamas su null", async () => {
    await POST(jsonRequest({ ingredients: ["Kiaušiniai"] }));

    expect(mockResolveUserId).toHaveBeenCalledWith(null);
  });

  it("kai yra userId, kviečiamas saveRecipesToHistory(userId, recipes)", async () => {
    mockResolveUserId.mockResolvedValueOnce("user-1");

    const response = await POST(
      jsonRequest({ ingredients: ["Kiaušiniai"] }, { Authorization: "Bearer token-123" })
    );

    expect(response.status).toBe(200);
    expect(mockSaveHistory).toHaveBeenCalledWith("user-1", sampleRecipes);
  });

  it("kai userId null, saveRecipesToHistory nekviečiamas", async () => {
    await POST(jsonRequest({ ingredients: ["Kiaušiniai"] }));

    expect(mockSaveHistory).not.toHaveBeenCalled();
  });

  it("resolveUserIdFromBearer klaida → vis tiek 200, console.error su istorijos žyme", async () => {
    const historyError = new Error("auth neveikia");
    mockResolveUserId.mockRejectedValueOnce(historyError);

    const response = await POST(jsonRequest({ ingredients: ["Kiaušiniai"] }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ recipes: sampleRecipes });
    expect(consoleErrorSpy).toHaveBeenCalledWith("[generate-recipe] Istorijos įrašymo klaida:", historyError);
  });

  it("saveRecipesToHistory klaida → vis tiek 200, console.error su istorijos žyme", async () => {
    const historyError = new Error("DB neveikia");
    mockResolveUserId.mockResolvedValueOnce("user-1");
    mockSaveHistory.mockRejectedValueOnce(historyError);

    const response = await POST(jsonRequest({ ingredients: ["Kiaušiniai"] }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ recipes: sampleRecipes });
    expect(consoleErrorSpy).toHaveBeenCalledWith("[generate-recipe] Istorijos įrašymo klaida:", historyError);
  });
});

describe("Generavimo klaidos", () => {
  it("timeout → 500 „Užklausa užtruko per ilgai. Bandykite dar kartą.“", async () => {
    const timeoutError = new Error("Request timeout");
    mockGenerateRecipes.mockRejectedValueOnce(timeoutError);

    const response = await POST(jsonRequest({ ingredients: ["Kiaušiniai"] }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Užklausa užtruko per ilgai. Bandykite dar kartą." });
    expect(consoleErrorSpy).toHaveBeenCalledWith("[generate-recipe] Klaida:", timeoutError);
    expect(mockResolveUserId).not.toHaveBeenCalled();
  });

  it.each([
    ["kitas Error", new Error("Network error")],
    ["ne Error reikšmė", "x"],
  ])("%s → 500 „Nepavyko sugeneruoti receptų. Bandykite dar kartą.“", async (_name, error) => {
    mockGenerateRecipes.mockRejectedValueOnce(error);

    const response = await POST(jsonRequest({ ingredients: ["Kiaušiniai"] }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Nepavyko sugeneruoti receptų. Bandykite dar kartą." });
    expect(consoleErrorSpy).toHaveBeenCalledWith("[generate-recipe] Klaida:", error);
  });
});
