// Task 2.2 (Logic): API route — priima ingredientus, grąžina receptus
// REQ-7: po sėkmingo generavimo automatiškai įrašo receptus į istoriją.
// ND2 A-R3: POST tik koordinuoja etapus, o jų logika – lib/generateRecipeRequest.ts.
import { NextRequest, NextResponse } from "next/server";
import { generateRecipes } from "@/lib/generateRecipes";
import {
  GenerateRecipeInput,
  generateErrorMessage,
  parseGenerateRecipeBody,
  saveHistorySafely,
} from "@/lib/generateRecipeRequest";

export async function POST(request: NextRequest) {
  // 1. Išanalizuoti užklausą
  let input: GenerateRecipeInput;
  try {
    input = parseGenerateRecipeBody(await request.json());
  } catch {
    return NextResponse.json(
      { error: "Neteisingas užklausos formatas." },
      { status: 400 }
    );
  }

  // 2. Patikrinti (AC-1: ingredientų sąrašas negali būti tuščias)
  const { ingredients, excludeTitles, preferences } = input;
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return NextResponse.json(
      { error: "Ingredientų sąrašas yra tuščias." },
      { status: 400 }
    );
  }

  try {
    // 3. Sugeneruoti
    const recipes = await generateRecipes(ingredients, excludeTitles, preferences);

    // 4. Įrašyti istoriją (REQ-7)
    await saveHistorySafely(request.headers.get("authorization"), recipes);

    // 5. Atsakyti
    return NextResponse.json({ recipes });
  } catch (error) {
    // AC-4: Klaida registruojama žurnale
    console.error("[generate-recipe] Klaida:", error);
    return NextResponse.json({ error: generateErrorMessage(error) }, { status: 500 });
  }
}
