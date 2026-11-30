// ND2 B-R1: recipeClient pagalbinių funkcijų unit testai (be React).
import {
  buildAuthHeaders,
  getErrorMessage,
  getRateLimitError,
  getRecipeTitles,
  isEmptyRecipeList,
  requestRecipes,
  saveHistoryLocally,
} from "@/lib/recipeClient";
import { Recipe } from "@/types/recipe";

function makeRecipe(title: string): Recipe {
  return {
    title,
    servings: 2,
    ingredients: [],
    steps: [],
    missing_ingredients: [],
    estimated_calories: 100,
  };
}

const LIMIT = 10_000;

describe("getRateLimitError", () => {
  it("kai užklausų dar nebuvo (0), grąžina null net ir mažam now", () => {
    expect(getRateLimitError(0, 5_000, LIMIT)).toBeNull();
  });

  it.each([
    [103_500, "Per dažnai spaudžiate mygtuką. Palaukite dar 7 sek."],
    [100_001, "Per dažnai spaudžiate mygtuką. Palaukite dar 10 sek."],
    [109_999, "Per dažnai spaudžiate mygtuką. Palaukite dar 1 sek."],
  ])("now = %i → „%s“ (Math.ceil)", (now, expected) => {
    expect(getRateLimitError(100_000, now, LIMIT)).toBe(expected);
  });

  it.each([110_000, 150_000])("praėjus ≥ 10 s (now = %i) → null", (now) => {
    expect(getRateLimitError(100_000, now, LIMIT)).toBeNull();
  });
});

describe("getRecipeTitles", () => {
  it("null → []", () => {
    expect(getRecipeTitles(null)).toEqual([]);
  });

  it("grąžina pavadinimus ta pačia tvarka", () => {
    expect(getRecipeTitles([makeRecipe("Omletas"), makeRecipe("Blynai")])).toEqual(["Omletas", "Blynai"]);
  });
});

describe("buildAuthHeaders", () => {
  it("su tokenu prideda Authorization", () => {
    expect(buildAuthHeaders("tok")).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer tok",
    });
  });

  it.each([undefined, ""])("be tokeno (%j) – tik Content-Type", (token) => {
    expect(buildAuthHeaders(token)).toEqual({ "Content-Type": "application/json" });
  });
});

describe("requestRecipes", () => {
  const payload = { ingredients: ["Sviestas"], excludeTitles: ["Omletas"], preferences: { allergies: [], diets: [] } };
  const headers = { "Content-Type": "application/json" };
  let fetchMock: jest.Mock;

  function respond(body: unknown, ok: boolean) {
    fetchMock.mockResolvedValueOnce({ ok, json: async () => body });
  }

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("siunčia POST /api/generate-recipe su JSON kūnu ir grąžina receptus", async () => {
    const recipes = [makeRecipe("Blynai")];
    respond({ recipes }, true);

    await expect(requestRecipes(payload, headers)).resolves.toEqual(recipes);
    expect(fetchMock).toHaveBeenCalledWith("/api/generate-recipe", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  });

  it("ne ok su error → meta klaidą su serverio pranešimu", async () => {
    respond({ error: "Serverio klaida" }, false);

    await expect(requestRecipes(payload, headers)).rejects.toThrow("Serverio klaida");
  });

  it("ne ok be error → meta numatytąją klaidą", async () => {
    respond({}, false);

    await expect(requestRecipes(payload, headers)).rejects.toThrow("Nepavyko sugeneruoti receptų.");
  });
});

describe("isEmptyRecipeList", () => {
  it.each([
    [undefined, true],
    [null, true],
    [[], true],
    [[makeRecipe("Omletas")], false],
  ])("%j → %s", (recipes, expected) => {
    expect(isEmptyRecipeList(recipes)).toBe(expected);
  });
});

describe("getErrorMessage", () => {
  it("Error → jo pranešimas", () => {
    expect(getErrorMessage(new Error("Tinklo klaida"), "numatytasis")).toBe("Tinklo klaida");
  });

  it("ne Error → numatytasis tekstas", () => {
    expect(getErrorMessage("x", "numatytasis")).toBe("numatytasis");
  });
});

describe("saveHistoryLocally", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.spyOn(Date, "now").mockReturnValue(42);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("įrašo naujus receptus pirmus, ne daugiau 10", () => {
    const existing = Array.from({ length: 10 }, (_, i) => ({
      id: `senas-${i}`,
      title: `Senas ${i}`,
      recipe: makeRecipe(`Senas ${i}`),
      createdAt: "2026-01-01T00:00:00.000Z",
    }));
    localStorage.setItem("recipeHistory", JSON.stringify(existing));

    saveHistoryLocally([makeRecipe("Omletas"), makeRecipe("Blynai")]);

    const history = JSON.parse(localStorage.getItem("recipeHistory")!);
    expect(history).toHaveLength(10);
    expect(history.map((e: { id: string }) => e.id).slice(0, 3)).toEqual(["42-Omletas", "42-Blynai", "senas-0"]);
    expect(history[0].createdAt).toBe(history[1].createdAt);
  });

  it("kai istorijos nėra, sukuria naują", () => {
    saveHistoryLocally([makeRecipe("Omletas")]);

    const history = JSON.parse(localStorage.getItem("recipeHistory")!);
    expect(history).toEqual([
      { id: "42-Omletas", title: "Omletas", recipe: makeRecipe("Omletas"), createdAt: expect.any(String) },
    ]);
  });

  it("sugadintas JSON ignoruojamas – saugykla nekeičiama, klaida nemetama", () => {
    localStorage.setItem("recipeHistory", "{sugadinta");

    expect(() => saveHistoryLocally([makeRecipe("Omletas")])).not.toThrow();
    expect(localStorage.getItem("recipeHistory")).toBe("{sugadinta");
  });
});
