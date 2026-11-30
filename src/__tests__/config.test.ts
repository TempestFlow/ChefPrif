// ND2 B-R4: bendros kliento konfigūracijos testai.
// isDemo apskaičiuojamas importo metu, todėl kiekvienam atvejui modulis
// įkeliamas izoliuotai, prieš tai nustačius NEXT_PUBLIC_SUPABASE_URL.
type ConfigModule = typeof import("@/lib/config");

const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

async function loadConfig(supabaseUrl: string | undefined): Promise<ConfigModule> {
  if (supabaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = supabaseUrl;
  }
  let config!: ConfigModule;
  await jest.isolateModulesAsync(async () => {
    config = await import("@/lib/config");
  });
  return config;
}

afterEach(() => {
  if (originalUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
  }
});

describe("isDemo", () => {
  it.each([
    ["URL nenustatytas", undefined, true],
    ["tuščias URL", "", true],
    ["demo URL", "https://demo.supabase.co", true],
    ["tikras Supabase URL", "https://test.supabase.co", false],
  ])("%s → %s", async (_name, url, expected) => {
    const { isDemo } = await loadConfig(url);
    expect(isDemo).toBe(expected);
  });
});

describe("localStorage raktai", () => {
  it("sutampa su anksčiau naudotais raktais (duomenų formatas nesikeičia)", async () => {
    const config = await loadConfig(undefined);
    expect(config.SAVED_RECIPES_STORAGE_KEY).toBe("savedRecipes");
    expect(config.HISTORY_STORAGE_KEY).toBe("recipeHistory");
    expect(config.PREFERENCES_STORAGE_KEY).toBe("userPreferences");
  });
});
