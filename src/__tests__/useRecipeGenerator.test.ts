// ND2 B-R2: useRecipeGenerator hook testai (renderHook).
// Sesija perduodama kaip getAccessToken funkcija, todėl Supabase mock'inti nereikia.
import { renderHook, act } from "@testing-library/react";
import { useRecipeGenerator } from "@/hooks/useRecipeGenerator";
import { Recipe } from "@/types/recipe";

const omletas: Recipe = {
  title: "Omletas",
  servings: 2,
  ingredients: [],
  steps: [],
  missing_ingredients: [],
  estimated_calories: 200,
};

let fetchMock: jest.Mock;
const setError = jest.fn();
const setShowSaved = jest.fn();
const getAccessToken = jest.fn();

function renderGenerator(isDemo: boolean) {
  return renderHook(() =>
    useRecipeGenerator({
      isDemo,
      ingredients: ["Kiaušiniai"],
      preferences: { allergies: [], diets: [] },
      getAccessToken,
      setError,
      setShowSaved,
    })
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  fetchMock = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ recipes: [omletas] }) });
  global.fetch = fetchMock as unknown as typeof fetch;
  getAccessToken.mockResolvedValue("tok");
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("useRecipeGenerator", () => {
  it("sėkmė: siunčia užklausą su tokenu, nustato receptus ir grąžina į sugeneruotų vaizdą", async () => {
    const { result } = renderGenerator(false);

    await act(() => result.current.generateRecipes());

    expect(fetchMock).toHaveBeenCalledWith("/api/generate-recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
      body: JSON.stringify({ ingredients: ["Kiaušiniai"], excludeTitles: [], preferences: { allergies: [], diets: [] } }),
    });
    expect(result.current.recipes).toEqual([omletas]);
    expect(result.current.isLoading).toBe(false);
    expect(setError).toHaveBeenCalledWith(null);
    expect(setShowSaved).toHaveBeenCalledWith(false);
    expect(localStorage.getItem("recipeHistory")).toBeNull();
  });

  it("demo režimu įrašo istoriją į localStorage", async () => {
    const { result } = renderGenerator(true);

    await act(() => result.current.generateRecipes());

    expect(JSON.parse(localStorage.getItem("recipeHistory")!)[0].title).toBe("Omletas");
  });

  it("antras kvietimas per 10 s grąžina ribos klaidą be užklausos", async () => {
    const nowSpy = jest.spyOn(Date, "now").mockReturnValue(100_000);
    const { result } = renderGenerator(false);
    await act(() => result.current.generateRecipes());

    nowSpy.mockReturnValue(101_000);
    await act(() => result.current.generateRecipes());

    expect(setError).toHaveBeenLastCalledWith("Per dažnai spaudžiate mygtuką. Palaukite dar 9 sek.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("tuščias sąrašas → klaida, receptai nekeičiami", async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ recipes: [] }) });
    const { result } = renderGenerator(false);

    await act(() => result.current.generateRecipes());

    expect(setError).toHaveBeenLastCalledWith("Naujų receptų nerasta. Pabandykite pakeisti ingredientus.");
    expect(result.current.recipes).toBeNull();
    expect(setShowSaved).not.toHaveBeenCalled();
  });

  it("tokeno gavimo klaida → klaidos pranešimas, isLoading grįžta į false", async () => {
    getAccessToken.mockRejectedValueOnce(new Error("Sesijos klaida"));
    const { result } = renderGenerator(false);

    await act(() => result.current.generateRecipes());

    expect(setError).toHaveBeenLastCalledWith("Sesijos klaida");
    expect(result.current.isLoading).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
