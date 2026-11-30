// ND2 A-R1: getBearerToken unit testai.
// Tie patys atvejai kaip A-T3 charakterizacijos testuose, bet tiesiogiai
// funkcijai – be Supabase mock'ų ir be HTTP užklausų.
import { getBearerToken } from "@/lib/bearerToken";

describe("getBearerToken", () => {
  it.each([
    ["null", null],
    ["tuščia eilutė", ""],
    ["kita schema", "Basic abc"],
    ["tik žodis Bearer", "Bearer"],
    ["Bearer ir tarpas", "Bearer "],
    ["tokenas tik iš tarpų", "Bearer   "],
    ["be tarpo po Bearer", "Bearerabc"],
    ["per trumpa antraštė", "Bear"],
  ])("%s → null", (_name, header) => {
    expect(getBearerToken(header)).toBeNull();
  });

  it.each([
    ["Bearer abc", "abc"],
    ["bearer abc", "abc"],
    ["BEARER abc", "abc"],
    ["Bearer    abc", "abc"],
    ["Bearer\tabc", "abc"],
    ["Bearer abc def", "abc def"],
    ["Bearer abc ", "abc "],
  ])("%j → %j", (header, token) => {
    expect(getBearerToken(header)).toBe(token);
  });
});
