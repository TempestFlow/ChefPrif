/**
 * @jest-environment node
 */
// ND2 A-R3: POST /api/generate-recipe pagalbinių funkcijų unit testai.
// Kiekvienas etapas testuojamas atskirai, be NextRequest ir be OpenAI.
jest.mock("@/lib/recipeHistory", () => ({
  resolveUserIdFromBearer: jest.fn(),
  saveRecipesToHistory: jest.fn(),
}));

import {
  generateErrorMessage,
  parseGenerateRecipeBody,
  sanitizePreferences,
  saveHistorySafely,
} from "@/lib/generateRecipeRequest";
import { resolveUserIdFromBearer, saveRecipesToHistory } from "@/lib/recipeHistory";
import { EMPTY_PREFERENCES } from "@/types/preferences";
import { Recipe } from "@/types/recipe";

const mockResolveUserId = resolveUserIdFromBearer as jest.MockedFunction<typeof resolveUserIdFromBearer>;
const mockSaveHistory = saveRecipesToHistory as jest.MockedFunction<typeof saveRecipesToHistory>;

const recipes: Recipe[] = [
  {
    title: "Omletas",
    servings: 2,
    ingredients: ["2 kiaušiniai"],
    steps: ["Kepti"],
    missing_ingredients: [],
    estimated_calories: 200,
  },
];

beforeEach(() => {
  jest.clearAllMocks();
});

describe("parseGenerateRecipeBody", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
  ])("kūnas %s → meta klaidą (virsta 400 „Neteisingas užklausos formatas.“)", (_name, body) => {
    expect(() => parseGenerateRecipeBody(body)).toThrow(TypeError);
  });

  it("skaičius → ingredients undefined, kiti laukai numatytieji", () => {
    expect(parseGenerateRecipeBody(5)).toEqual({
      ingredients: undefined,
      excludeTitles: [],
      preferences: EMPTY_PREFERENCES,
    });
  });

  it("perduoda ingredientus be pakeitimų ir išvalo kitus laukus", () => {
    expect(
      parseGenerateRecipeBody({
        ingredients: ["Pomidoras"],
        excludeTitles: ["Salotos"],
        preferences: { allergies: ["riešutai", 1], diets: "veganiška" },
      })
    ).toEqual({
      ingredients: ["Pomidoras"],
      excludeTitles: ["Salotos"],
      preferences: { allergies: ["riešutai"], diets: [] },
    });
  });

  it("excludeTitles ne masyvas → []", () => {
    expect(parseGenerateRecipeBody({ ingredients: [], excludeTitles: "Salotos" }).excludeTitles).toEqual([]);
  });
});

describe("sanitizePreferences", () => {
  it.each([
    ["undefined", undefined],
    ["null", null],
    ["tekstas", "veganiška"],
    ["skaičius", 3],
  ])("%s → tuščios preferencijos", (_name, raw) => {
    expect(sanitizePreferences(raw)).toBe(EMPTY_PREFERENCES);
  });

  it("palieka tik tekstus, ne masyvas virsta []", () => {
    expect(sanitizePreferences({ allergies: ["laktozė", 5, null], diets: "veganiška" })).toEqual({
      allergies: ["laktozė"],
      diets: [],
    });
    expect(sanitizePreferences({ allergies: "riešutai", diets: ["veganiška", false] })).toEqual({
      allergies: [],
      diets: ["veganiška"],
    });
  });
});

describe("saveHistorySafely", () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("kai vartotojas nustatytas, įrašo receptus į jo istoriją", async () => {
    mockResolveUserId.mockResolvedValueOnce("user-1");

    await saveHistorySafely("Bearer abc", recipes);

    expect(mockResolveUserId).toHaveBeenCalledWith("Bearer abc");
    expect(mockSaveHistory).toHaveBeenCalledWith("user-1", recipes);
  });

  it("kai vartotojas nenustatytas, istorijos neįrašo", async () => {
    mockResolveUserId.mockResolvedValueOnce(null);

    await saveHistorySafely(null, recipes);

    expect(mockSaveHistory).not.toHaveBeenCalled();
  });

  it("klaidos nemeta, tik registruoja console.error", async () => {
    const error = new Error("DB neveikia");
    mockResolveUserId.mockResolvedValueOnce("user-1");
    mockSaveHistory.mockRejectedValueOnce(error);

    await expect(saveHistorySafely("Bearer abc", recipes)).resolves.toBeUndefined();
    expect(consoleErrorSpy).toHaveBeenCalledWith("[generate-recipe] Istorijos įrašymo klaida:", error);
  });
});

describe("generateErrorMessage", () => {
  it.each([
    ["timeout Error", new Error("Request timeout"), "Užklausa užtruko per ilgai. Bandykite dar kartą."],
    ["kitas Error", new Error("Network error"), "Nepavyko sugeneruoti receptų. Bandykite dar kartą."],
    ["ne Error su žodžiu timeout", "timeout", "Nepavyko sugeneruoti receptų. Bandykite dar kartą."],
  ])("%s → „%s“", (_name, error, expected) => {
    expect(generateErrorMessage(error)).toBe(expected);
  });
});
