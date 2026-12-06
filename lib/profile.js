import { query } from "./db";

// What a user can tell FridgeChef about themselves. Every AI request uses it.
export const DIET_OPTIONS = ["Vegetarian", "Vegan", "Pescatarian", "Gluten-free", "Dairy-free", "Halal", "Kosher", "High-protein"];
export const SKILL_OPTIONS = ["Beginner", "Comfortable", "Confident"];

const text = (value, max = 300) => String(value ?? "").trim().slice(0, max);
const int = (value, min, max) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

// Cleans whatever the browser sent into a safe, predictable profile object.
export function cleanProfile(input = {}) {
  return {
    diet: Array.isArray(input.diet) ? input.diet.filter((d) => DIET_OPTIONS.includes(d)) : [],
    allergies: text(input.allergies),
    likes: text(input.likes),
    dislikes: text(input.dislikes),
    skill: SKILL_OPTIONS.includes(input.skill) ? input.skill : "",
    household: int(input.household, 1, 12),
    max_time: int(input.max_time, 5, 240),
    budget: Boolean(input.budget),
  };
}

export function hasProfile(profile) {
  const p = cleanProfile(profile);
  return Boolean(p.diet.length || p.allergies || p.likes || p.dislikes || p.skill || p.household || p.max_time || p.budget);
}

export async function saveProfile(userId, input) {
  const profile = cleanProfile(input);
  await query("UPDATE users SET profile = $2 WHERE id = $1", [userId, JSON.stringify(profile)]);
  return profile;
}

// The meals a user has rated, newest first. This is what FridgeChef learns from.
export async function getReviews(userId, limit = 30) {
  return query(
    `SELECT id, plan_id, day_index, title, rating, note, created_at
     FROM meal_reviews WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
}

export function summariseReviews(reviews) {
  const rated = reviews.filter((r) => r.rating);
  return {
    loved: rated.filter((r) => r.rating >= 4),
    disliked: rated.filter((r) => r.rating <= 2),
    cookedCount: reviews.length,
  };
}

// Turns the profile and past ratings into instructions for the AI.
export function buildPersonalContext(profile, reviews) {
  const p = cleanProfile(profile);
  const lines = [];
  if (p.allergies) lines.push(`ALLERGIES (strict, never include these or anything made from them): ${p.allergies}`);
  if (p.diet.length) lines.push(`Diet (strict): ${p.diet.join(", ")}`);
  if (p.likes) lines.push(`Likes: ${p.likes}`);
  if (p.dislikes) lines.push(`Dislikes (avoid): ${p.dislikes}`);
  if (p.skill) lines.push(`Cooking skill: ${p.skill}`);
  if (p.household) lines.push(`Cooking for: ${p.household} ${p.household === 1 ? "person" : "people"} (set servings to match)`);
  if (p.max_time) lines.push(`Usually has at most ${p.max_time} minutes to cook`);
  if (p.budget) lines.push("On a tight budget: keep any extra ingredients cheap and few");

  const rated = reviews.filter((r) => r.rating).slice(0, 15);
  if (rated.length) {
    lines.push("", "Their ratings of meals they actually cooked (newest first). Learn from these:");
    for (const r of rated) {
      lines.push(`- "${r.title}": ${r.rating}/5${r.note ? `, they said: "${text(r.note, 200)}"` : ""}`);
    }
    lines.push(
      "Lean towards the flavours, cuisines and styles they rated 4-5. Avoid what they rated 1-2 and anything their comments complain about. Don't repeat a recipe they rated low."
    );
  }
  if (!lines.length) return "";
  return `About this cook:\n${lines.join("\n")}`;
}

// Everything the AI needs to personalise a request for this user.
export async function getPersonalContext(user) {
  const rows = await query("SELECT profile FROM users WHERE id = $1", [user.id]);
  const reviews = await getReviews(user.id);
  return buildPersonalContext(rows[0]?.profile || {}, reviews);
}
