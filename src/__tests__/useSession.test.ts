// ND2 B-R2: useSession hook testai (renderHook).
import { renderHook, waitFor, act } from "@testing-library/react";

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

import { useSession } from "@/hooks/useSession";

const SESSION = { data: { session: { access_token: "tok-1", user: { email: "vardas@pastas.lt" } } } };

beforeEach(() => {
  jest.clearAllMocks();
});

describe("useSession", () => {
  it("su sesija nustato el. paštą ir vieną kartą kviečia onSessionReady(token)", async () => {
    mockGetSession.mockResolvedValue(SESSION);
    const onSessionReady = jest.fn();

    const { result, rerender } = renderHook(() => useSession(onSessionReady));
    await waitFor(() => expect(result.current.userEmail).toBe("vardas@pastas.lt"));
    rerender();

    expect(onSessionReady).toHaveBeenCalledTimes(1);
    expect(onSessionReady).toHaveBeenCalledWith("tok-1");
    expect(mockGetSession).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("be sesijos nukreipia į /login ir onSessionReady nekviečia", async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });
    const onSessionReady = jest.fn();

    renderHook(() => useSession(onSessionReady));

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/login"));
    expect(onSessionReady).not.toHaveBeenCalled();
  });

  it("sesija be el. pašto → userEmail null", async () => {
    mockGetSession.mockResolvedValue({ data: { session: { access_token: "tok-1", user: {} } } });
    const onSessionReady = jest.fn();

    const { result } = renderHook(() => useSession(onSessionReady));

    await waitFor(() => expect(onSessionReady).toHaveBeenCalledWith("tok-1"));
    expect(result.current.userEmail).toBeNull();
  });

  it("getAccessToken grąžina dabartinės sesijos tokeną", async () => {
    mockGetSession.mockResolvedValue(SESSION);
    const { result } = renderHook(() => useSession(jest.fn()));

    await expect(result.current.getAccessToken()).resolves.toBe("tok-1");

    mockGetSession.mockResolvedValue({ data: { session: null } });
    await expect(result.current.getAccessToken()).resolves.toBeUndefined();
  });

  it("logout atjungia ir nukreipia į /login", async () => {
    mockGetSession.mockResolvedValue(SESSION);
    mockSignOut.mockResolvedValue({ error: null });
    const { result } = renderHook(() => useSession(jest.fn()));

    await act(() => result.current.logout());

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith("/login");
  });
});
