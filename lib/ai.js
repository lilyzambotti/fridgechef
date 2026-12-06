import Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL } from "./config";

// Shared fields for one recipe. The API guarantees answers match these schemas,
// so the app can display them safely.
const RECIPE_FIELDS = {
  title: { type: "string" },
  description: { type: "string", description: "One appetizing sentence." },
  personal_note: {
    type: "string",
    description:
      "One short sentence telling this cook why the recipe suits them, referring to their profile or past ratings (e.g. 'Spicy like the tacos you rated 5 stars, and peanut-free.'). Empty string if nothing is known about them.",
  },
  time_minutes: { type: "integer" },
  difficulty: { type: "string", enum: ["Easy", "Medium", "Hard"] },
  servings: { type: "integer" },
  ingredients_used: {
    type: "array",
    description: "Ingredients with quantities, using what the user has.",
    items: { type: "string" },
  },
  missing_ingredients: {
    type: "array",
    description: "Anything needed that the user did not list (empty if nothing). Basic pantry staples like salt, pepper, oil and water do not count as missing.",
    items: { type: "string" },
  },
  steps: { type: "array", items: { type: "string" } },
};
const RECIPE_REQUIRED = Object.keys(RECIPE_FIELDS);

const RECIPE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["ingredients_found", "recipes"],
  properties: {
    ingredients_found: {
      type: "array",
      description: "Ingredients identified from the user's text and/or photo.",
      items: { type: "string" },
    },
    recipes: {
      type: "array",
      description: "Exactly 3 recipes.",
      items: { type: "object", additionalProperties: false, required: RECIPE_REQUIRED, properties: RECIPE_FIELDS },
    },
  },
};

const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["pantry_items", "meals", "shopping_list", "prep_tip"],
  properties: {
    pantry_items: {
      type: "array",
      description: "The user's ingredients as a clean list of short names (e.g. 'rice', 'eggs', 'spinach'), one per item.",
      items: { type: "string" },
    },
    meals: {
      type: "array",
      description: "One dinner per day, in the order they should be cooked.",
      items: {
        type: "object",
        additionalProperties: false,
        required: [...RECIPE_REQUIRED, "pantry_items_used"],
        properties: {
          ...RECIPE_FIELDS,
          pantry_items_used: {
            type: "array",
            description: "Which entries of pantry_items this meal uses up, copied exactly.",
            items: { type: "string" },
          },
        },
      },
    },
    shopping_list: {
      type: "array",
      description: "Everything to buy for the whole week, combined and de-duplicated, with rough quantities.",
      items: { type: "string" },
    },
    prep_tip: { type: "string", description: "One practical tip for the week, e.g. cooking extra rice on day 1 for day 3." },
  },
};

const BASE_PROMPT = `You are FridgeChef, a friendly home-cooking assistant for students and people cooking for themselves for the first time.
Assume they have basic pantry staples: salt, pepper, cooking oil and water.
Write clear steps a beginner can follow, without numbering them yourself.
If you are told about the cook (allergies, diet, likes, dislikes, ratings of past meals), personalise everything to them. Allergies and diets are strict rules.`;

const RECIPE_PROMPT = `${BASE_PROMPT}
The user tells you (in text and/or a photo of their fridge or pantry) what food they have.
Suggest exactly 3 recipes they can realistically cook now, favouring recipes that use what they already have and need few or no extra ingredients.
If the input contains no recognisable food, return an empty ingredients_found list and an empty recipes list.`;

const PLAN_PROMPT = `${BASE_PROMPT}
Plan dinners for the coming days using the food the user already has, so as little as possible goes to waste.
Use perishable items (fresh vegetables, meat, fish, dairy) in the earliest meals. Spread ingredients sensibly across the week and vary cuisines so it doesn't get boring.
Keep extra purchases short and cheap. Keep each recipe's steps concise (about 4-7 steps).`;

export class AiError extends Error {}

const MODELS_WITH_FALLBACK = ["claude-opus-5-5", "claude-opus-5", "claude-fable-5-1", "claude-sonnet-5-5"];

async function askClaude({ system, content, schema }) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new AiError("The AI feature isn't configured yet (ANTHROPIC_API_KEY is missing).");
  }
  const client = new Anthropic();

  let response;
  try {
    const request = {
      model: AI_MODEL,
      max_tokens: 16000,
      system,
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      messages: [{ role: "user", content }],
    };
    // Larger models can retry a safety-filter refusal on a fallback model. Haiku doesn't support this.
    response = MODELS_WITH_FALLBACK.includes(AI_MODEL)
      ? await client.beta.messages.create({ ...request, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
      : await client.messages.create(request);
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new AiError("The AI API key is invalid.");
    if (err instanceof Anthropic.RateLimitError) throw new AiError("The kitchen is busy right now. Please try again in a minute.");
    if (err instanceof Anthropic.BadRequestError) throw new AiError("That request couldn't be processed. Try a smaller photo or shorter list.");
    if (err instanceof Anthropic.APIError) throw new AiError("The AI service had a problem. Please try again.");
    throw err;
  }

  if (response.stop_reason === "refusal") throw new AiError("Sorry, we couldn't create recipes for that request.");
  if (response.stop_reason === "max_tokens") throw new AiError("The answer was cut off. Please try again with fewer ingredients.");

  return JSON.parse(
    response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
  );
}

function withPersonalContext(text, personalContext) {
  return personalContext ? `${personalContext}\n\n---\n\n${text}` : text;
}

export async function generateRecipes({ ingredientsText, preferences, image, personalContext = "" }) {
  const content = [];
  if (image) {
    content.push({ type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } });
  }
  let text = ingredientsText ? `Ingredients I have:\n${ingredientsText}` : "Here is a photo of my fridge or pantry.";
  if (preferences) text += `\n\nFor this search: ${preferences}`;
  content.push({ type: "text", text: withPersonalContext(text, personalContext) });
  return askClaude({ system: RECIPE_PROMPT, content, schema: RECIPE_SCHEMA });
}

export async function generateMealPlan({ pantryText, days, notes, personalContext = "" }) {
  let text = `Plan ${days} dinners, one per day, using what I have.\n\nFood I have:\n${pantryText}`;
  if (notes) text += `\n\nThis week: ${notes}`;
  const plan = await askClaude({
    system: PLAN_PROMPT,
    content: [{ type: "text", text: withPersonalContext(text, personalContext) }],
    schema: PLAN_SCHEMA,
  });
  plan.meals = plan.meals.slice(0, days);
  return plan;
}
