import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { generateMealPlan, AiError } from "@/lib/ai";
import { getPersonalContext } from "@/lib/profile";

export const maxDuration = 120;

// Creates a new weekly meal plan from what the user has.
export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (!user.is_pro) return NextResponse.json({ error: "The weekly meal planner is a Pro feature.", upgrade: true }, { status: 402 });

  const body = await request.json().catch(() => ({}));
  const pantryText = String(body.pantry || "").trim().slice(0, 2000);
  const notes = String(body.notes || "").trim().slice(0, 300);
  const days = [3, 5, 7].includes(Number(body.days)) ? Number(body.days) : 5;
  if (!pantryText) return NextResponse.json({ error: "List the food you have this week." }, { status: 400 });

  try {
    const personalContext = await getPersonalContext(user);
    const plan = await generateMealPlan({ pantryText, days, notes, personalContext });
    const rows = await query(
      "INSERT INTO meal_plans (user_id, plan) VALUES ($1, $2) RETURNING id, plan, used_items, created_at",
      [user.id, JSON.stringify(plan)]
    );
    return NextResponse.json({ plan: rows[0] });
  } catch (err) {
    if (err instanceof AiError) return NextResponse.json({ error: err.message }, { status: 503 });
    console.error("Meal plan failed:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

// Saves which pantry items have been crossed off as used.
export async function PATCH(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const usedItems = Array.isArray(body.usedItems) ? body.usedItems.map((i) => String(i).slice(0, 100)).slice(0, 100) : [];
  await query("UPDATE meal_plans SET used_items = $3 WHERE id = $1 AND user_id = $2", [
    Number(body.planId),
    user.id,
    JSON.stringify(usedItems),
  ]);
  return NextResponse.json({ ok: true });
}
