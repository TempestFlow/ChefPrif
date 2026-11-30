// Bendra Authorization antraštės skaitymo funkcija (ND2 A-R1).
// Anksčiau ta pati reguliarioji išraiška /^Bearer\s+(.+)$/i buvo kartojama
// lib/recipeHistory.ts ir api/user/preferences/route.ts. Joje \s+ ir (.+)
// konkuruoja dėl tų pačių tarpų (SonarQube: lėta reguliarioji išraiška),
// todėl čia ta pati taisyklė įgyvendinta paprastais eilučių veiksmais.
const BEARER_PREFIX = "bearer";

/**
 * Grąžina tokeną iš antraštės „Bearer <tokenas>“ arba null.
 * Prefiksas tikrinamas nepaisant raidžių dydžio, po jo turi būti bent vienas
 * tarpo simbolis, o tokenas – visa likusi dalis be pradinių tarpų.
 */
export function getBearerToken(header: string | null): string | null {
  if (!header?.toLowerCase().startsWith(BEARER_PREFIX)) return null;

  const afterPrefix = header.slice(BEARER_PREFIX.length);
  const token = afterPrefix.trimStart();
  const hasSeparator = token.length < afterPrefix.length;

  return hasSeparator && token.length > 0 ? token : null;
}
