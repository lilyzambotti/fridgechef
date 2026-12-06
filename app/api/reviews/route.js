import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// Marks a meal as cooked and/or rates it. FridgeChef learns from these ratings.
export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const title = String(body.title || "").trim().slice(0, 200);
  if (!title) return NextResponse.json({ error: "Missing meal name." }, { status: 400 });
  const rating = [1, 2, 3, 4, 5].includes(Number(body.rating)) ? Number(body.rating) : null;
  const note = String(body.note || "").trim().slice(0, 500) || null;

  // Updating a review this user already made.
  if (body.id) {
    const rows = await query(
      "UPDATE meal_reviews SET rating = $3, note = $4 WHERE id = $1 AND user_id = $2 RETURNING id",
      [Number(body.id), user.id, rating, note]
    );
    return NextResponse.json({ id: rows[0]?.id ?? null });
  }

  // A meal from a weekly plan: one review per plan day.
  if (body.planId != null && body.dayIndex != null) {
    const owns = await query("SELECT 1 FROM meal_plans WHERE id = $1 AND user_id = $2", [Number(body.planId), user.id]);
    if (!owns.length) return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    const rows = await query(
      `INSERT INTO meal_reviews (user_id, plan_id, day_index, title, rating, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (plan_id, day_index) DO UPDATE SET rating = EXCLUDED.rating, note = EXCLUDED.note
       RETURNING id`,
      [user.id, Number(body.planId), Number(body.dayIndex), title, rating, note]
    );
    return NextResponse.json({ id: rows[0].id });
  }

  const rows = await query(
    "INSERT INTO meal_reviews (user_id, title, rating, note) VALUES ($1, $2, $3, $4) RETURNING id",
    [user.id, title, rating, note]
  );
  return NextResponse.json({ id: rows[0].id });
}

// Un-marks a meal as cooked.
export async function DELETE(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const id = Number(new URL(request.url).searchParams.get("id"));
  await query("DELETE FROM meal_reviews WHERE id = $1 AND user_id = $2", [id, user.id]);
  return NextResponse.json({ ok: true });
}
