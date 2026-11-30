/**
 * @jest-environment node
 */
// ND2 A-T3: charakterizacijos testai Bearer tokeno skaitymui.
// Ta pati logika (/^Bearer\s+(.+)$/i) dabar kartojama dviejose vietose:
// lib/recipeHistory.ts (resolveUserIdFromBearer) ir api/user/preferences/route.ts.
// Testai užfiksuoja abiejų vietų elgseną prieš jas sujungiant (A-R1).
import { NextRequest } from "next/server";

const mockGetUser = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabaseServer: {
    auth: {
      getUser: (...args: unknown[]) => mockGetUser(...args),
    },
  },
}));

import { resolveUserIdFromBearer } from "@/lib/recipeHistory";

type PreferencesRoute = typeof import("@/app/api/user/preferences/route");

const USER_FOUND = { data: { user: { id: "u1" } }, error: null };
const INVALID_TOKEN = { data: { user: null }, error: { message: "invalid JWT" } };

beforeEach(() => {
  jest.clearAllMocks();
});

describe("resolveUserIdFromBearer (lib/recipeHistory.ts)", () => {
  it.each([
    ["null", null],
    ["tuščia eilutė", ""],
    ["kita schema", "Basic abc"],
    ["tik žodis Bearer", "Bearer"],
    ["Bearer ir tarpas", "Bearer "],
    ["be tarpo po Bearer", "Bearerabc"],
  ])("%s → null, getUser nekviečiamas", async (_name, header) => {
    await expect(resolveUserIdFromBearer(header)).resolves.toBeNull();
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it.each([
    ["Bearer abc", "abc"],
    ["bearer abc", "abc"],
    ["BEARER abc", "abc"],
    ["Bearer    abc", "abc"],
    ["Bearer\tabc", "abc"],
    ["Bearer abc def", "abc def"],
    ["Bearer abc ", "abc "],
  ])("%j → getUser(%j)", async (header, token) => {
    mockGetUser.mockResolvedValueOnce(USER_FOUND);

    await expect(resolveUserIdFromBearer(header)).resolves.toBe("u1");
    expect(mockGetUser).toHaveBeenCalledTimes(1);
    expect(mockGetUser).toHaveBeenCalledWith(token);
  });

  it("tokenas tik iš tarpų → galutinis rezultatas null", async () => {
    // Tikrinamas tik rezultatas, ne getUser argumentas: tokenas iš tarpų
    // negali būti teisingas, Supabase jį atmeta (čia – INVALID_TOKEN).
    mockGetUser.mockResolvedValue(INVALID_TOKEN);

    await expect(resolveUserIdFromBearer("Bearer   ")).resolves.toBeNull();
  });

  it("getUser grąžina { error } → null", async () => {
    mockGetUser.mockResolvedValueOnce({ error: { message: "invalid JWT" } });

    await expect(resolveUserIdFromBearer("Bearer abc")).resolves.toBeNull();
  });

  it("getUser grąžina { data: { user: null } } → null", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null } });

    await expect(resolveUserIdFromBearer("Bearer abc")).resolves.toBeNull();
  });

  it("getUser grąžina vartotoją → jo id", async () => {
    mockGetUser.mockResolvedValueOnce(USER_FOUND);

    await expect(resolveUserIdFromBearer("Bearer abc")).resolves.toBe("u1");
  });
});

describe("GET /api/user/preferences: tie patys tokeno atvejai", () => {
  // Maršrutas demo režimą (isDemo) apskaičiuoja importo metu, todėl aplinkos
  // kintamieji nustatomi PRIEŠ importą, o modulis įkeliamas izoliuotai.
  const savedEnv = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  let GET: PreferencesRoute["GET"];

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "x";
    await jest.isolateModulesAsync(async () => {
      ({ GET } = await import("@/app/api/user/preferences/route"));
    });
  });

  afterAll(() => {
    restoreEnv("NEXT_PUBLIC_SUPABASE_URL", savedEnv.url);
    restoreEnv("SUPABASE_SERVICE_ROLE_KEY", savedEnv.key);
  });

  function getWithAuthorization(header?: string) {
    const headers: Record<string, string> = header === undefined ? {} : { authorization: header };
    return GET(new NextRequest("http://localhost/api/user/preferences", { headers }));
  }

  async function expectUnauthorized(response: Response) {
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Neprisijungę." });
  }

  beforeEach(() => {
    mockGetUser.mockResolvedValue(INVALID_TOKEN);
  });

  it("be antraštės → 401, getUser nekviečiamas", async () => {
    await expectUnauthorized(await getWithAuthorization());
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it.each([
    ["tuščia eilutė", ""],
    ["kita schema", "Basic abc"],
    ["tik žodis Bearer", "Bearer"],
    ["Bearer ir tarpas", "Bearer "],
    ["be tarpo po Bearer", "Bearerabc"],
  ])("%s → 401, getUser nekviečiamas", async (_name, header) => {
    await expectUnauthorized(await getWithAuthorization(header));
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  // Pastaba: Headers (Fetch standartas) nukerpa tarpus antraštės reikšmės
  // pradžioje ir gale, todėl „Bearer abc “ maršrutą pasiekia kaip „Bearer abc“.
  it.each([
    ["Bearer abc", "abc"],
    ["bearer abc", "abc"],
    ["BEARER abc", "abc"],
    ["Bearer    abc", "abc"],
    ["Bearer\tabc", "abc"],
    ["Bearer abc def", "abc def"],
    ["Bearer abc ", "abc"],
  ])("%j → getUser(%j), klaida → 401", async (header, token) => {
    await expectUnauthorized(await getWithAuthorization(header));
    expect(mockGetUser).toHaveBeenCalledTimes(1);
    expect(mockGetUser).toHaveBeenCalledWith(token);
  });

  it("tokenas tik iš tarpų → 401 (tikrinamas tik rezultatas)", async () => {
    await expectUnauthorized(await getWithAuthorization("Bearer   "));
  });
});

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}
