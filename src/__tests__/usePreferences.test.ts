// ND2 B-R2: usePreferences hook testai (renderHook).
import { renderHook, act } from "@testing-library/react";
import { usePreferences } from "@/hooks/usePreferences";
import { EMPTY_PREFERENCES } from "@/types/preferences";

let fetchMock: jest.Mock;

beforeEach(() => {
  localStorage.clear();
  fetchMock = jest.fn();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("usePreferences", () => {
  it("pradžioje – tuščios preferencijos", () => {
    const { result } = renderHook(() => usePreferences({ isDemo: true }));
    expect(result.current.preferences).toBe(EMPTY_PREFERENCES);
  });

  it("demo režimu įkelia iš localStorage['userPreferences'], sugadintą JSON ignoruoja", async () => {
    const { result } = renderHook(() => usePreferences({ isDemo: true }));

    localStorage.setItem("userPreferences", "{sugadinta");
    await act(() => result.current.loadPreferences("tok"));
    expect(result.current.preferences).toBe(EMPTY_PREFERENCES);

    localStorage.setItem("userPreferences", JSON.stringify({ allergies: ["Riešutai"], diets: [] }));
    await act(() => result.current.loadPreferences("tok"));
    expect(result.current.preferences).toEqual({ allergies: ["Riešutai"], diets: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ne demo režimu įkelia iš /api/user/preferences su Authorization", async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ allergies: ["Pienas"], diets: "x" }) });
    const { result } = renderHook(() => usePreferences({ isDemo: false }));

    await act(() => result.current.loadPreferences("tok"));

    expect(fetchMock).toHaveBeenCalledWith("/api/user/preferences", {
      headers: { Authorization: "Bearer tok" },
    });
    expect(result.current.preferences).toEqual({ allergies: ["Pienas"], diets: [] });
  });

  it.each([
    ["ne ok", () => fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) })],
    ["išimtis", () => fetchMock.mockRejectedValueOnce(new Error("tinklas"))],
  ])("ne demo: %s → preferencijos nesikeičia", async (_name, arrange) => {
    arrange();
    const { result } = renderHook(() => usePreferences({ isDemo: false }));

    await act(() => result.current.loadPreferences("tok"));

    expect(result.current.preferences).toBe(EMPTY_PREFERENCES);
  });
});
