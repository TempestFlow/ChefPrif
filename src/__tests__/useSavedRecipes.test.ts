// ND2 B-R2: useSavedRecipes hook testai (renderHook).
// isDemo perduodamas parametru, todėl abu režimai testuojami be env triukų.
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSavedRecipes } from "@/hooks/useSavedRecipes";
import { Recipe } from "@/types/recipe";

const recipe: Recipe = {
  title: "Omletas",
  servings: 2,
  ingredients: [],
  steps: [],
  missing_ingredients: [],
  estimated_calories: 200,
};

let fetchMock: jest.Mock;
const setError = jest.fn();

function respond(body: unknown, ok = true) {
  fetchMock.mockResolvedValueOnce({ ok, json: async () => body });
}

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  fetchMock = jest.fn();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("useSavedRecipes demo režimu", () => {
  it("įkelia receptus iš localStorage arba tuščią sąrašą", async () => {
    const { result } = renderHook(() => useSavedRecipes({ isDemo: true, setError }));

    await act(() => result.current.loadSavedRecipes());
    expect(result.current.savedRecipes).toEqual([]);

    localStorage.setItem("savedRecipes", JSON.stringify([recipe]));
    await act(() => result.current.loadSavedRecipes());
    expect(result.current.savedRecipes).toEqual([recipe]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("toggleSave įrašo ir pašalina receptą localStorage", () => {
    const { result } = renderHook(() => useSavedRecipes({ isDemo: true, setError }));

    act(() => result.current.toggleSave(recipe));
    expect(JSON.parse(localStorage.getItem("savedRecipes")!)).toEqual([recipe]);

    act(() => result.current.toggleSave(recipe));
    expect(JSON.parse(localStorage.getItem("savedRecipes")!)).toEqual([]);
    expect(result.current.savedRecipes).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("useSavedRecipes ne demo režimu", () => {
  it("ok atsakymas → receptai iš /api/recipes/saved", async () => {
    respond({ recipes: [recipe] });
    const { result } = renderHook(() => useSavedRecipes({ isDemo: false, setError }));

    await act(() => result.current.loadSavedRecipes());

    expect(fetchMock).toHaveBeenCalledWith("/api/recipes/saved");
    expect(result.current.savedRecipes).toEqual([recipe]);
    expect(setError).not.toHaveBeenCalled();
  });

  it.each([
    ["ne ok su error", () => respond({ error: "Serverio klaida" }, false), "Serverio klaida"],
    ["ne ok be error", () => respond({}, false), "Nepavyko įkelti išsaugotų receptų."],
    ["išimtis", () => fetchMock.mockRejectedValueOnce(new Error("tinklas")), "Nepavyko įkelti išsaugotų receptų."],
  ])("%s → setError(„%s“)", async (_name, arrange, expected) => {
    arrange();
    const { result } = renderHook(() => useSavedRecipes({ isDemo: false, setError }));

    await act(() => result.current.loadSavedRecipes());

    expect(setError).toHaveBeenCalledWith(expected);
  });

  it("toggleSave siunčia /api/recipes/save, o antrą kartą – /api/recipes/unsave", () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({}) });
    const { result } = renderHook(() => useSavedRecipes({ isDemo: false, setError }));
    const request = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipe }),
    };

    act(() => result.current.toggleSave(recipe));
    expect(fetchMock).toHaveBeenLastCalledWith("/api/recipes/save", request);
    expect(result.current.savedRecipes).toEqual([recipe]);

    act(() => result.current.toggleSave(recipe));
    expect(fetchMock).toHaveBeenLastCalledWith("/api/recipes/unsave", request);
    expect(result.current.savedRecipes).toEqual([]);
    expect(localStorage.getItem("savedRecipes")).toBeNull();
  });
});

// Taisymas (fix): toggleSave laukia serverio atsakymo ir nepavykus atstato būseną.
describe("toggleSave laukia serverio atsakymo (ne demo)", () => {
  const SAVE_ERROR = "Nepavyko išsaugoti recepto. Bandykite dar kartą.";
  const UNSAVE_ERROR = "Nepavyko pašalinti recepto. Bandykite dar kartą.";

  // [veiksmas, sąrašas prieš, sąrašas po paspaudimo, klaidos tekstas]
  const actions: [string, Recipe[], Recipe[], string][] = [
    ["išsaugojimas", [], [recipe], SAVE_ERROR],
    ["pašalinimas", [recipe], [], UNSAVE_ERROR],
  ];

  // Hook'as ne demo režimu su jau įkeltais išsaugotais receptais.
  async function renderNonDemo(initial: Recipe[]) {
    respond({ recipes: initial });
    const { result } = renderHook(() => useSavedRecipes({ isDemo: false, setError }));
    await act(() => result.current.loadSavedRecipes());
    return result;
  }

  // Palaukia, kol pasibaigs visi jau paleisti Promise (setTimeout vykdomas po jų).
  async function flushPromises() {
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  }

  it.each(actions)("%s: ok → būsena lieka pakeista, klaidos nėra", async (_name, before, after) => {
    const result = await renderNonDemo(before);
    respond({}, true);

    act(() => result.current.toggleSave(recipe));
    await flushPromises();

    expect(result.current.savedRecipes).toEqual(after);
    expect(setError).not.toHaveBeenCalled();
  });

  it.each(actions)("%s: atsakymas ne ok → būsena atstatoma, rodoma klaida", async (_name, before, after, message) => {
    const result = await renderNonDemo(before);
    respond({}, false);

    act(() => result.current.toggleSave(recipe));
    expect(result.current.savedRecipes).toEqual(after); // optimistinis atnaujinimas

    await waitFor(() => expect(result.current.savedRecipes).toEqual(before));
    expect(setError).toHaveBeenCalledWith(message);
  });

  it.each(actions)("%s: fetch meta klaidą → būsena atstatoma, rodoma klaida", async (_name, before, after, message) => {
    const result = await renderNonDemo(before);
    fetchMock.mockRejectedValueOnce(new Error("tinklas"));

    act(() => result.current.toggleSave(recipe));
    expect(result.current.savedRecipes).toEqual(after); // optimistinis atnaujinimas

    await waitFor(() => expect(result.current.savedRecipes).toEqual(before));
    expect(setError).toHaveBeenCalledWith(message);
  });
});
