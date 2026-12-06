import { redirect } from "next/navigation";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import MealPlanner from "@/components/MealPlanner";
import UpgradeButton from "@/components/UpgradeButton";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatPrice } from "@/lib/config";

export const metadata = { title: "Meal plan | FridgeChef" };

export default async function PlanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let plan = null;
  const reviews = {};
  if (user.is_pro) {
    [plan] = await query(
      "SELECT id, plan, used_items, created_at FROM meal_plans WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
      [user.id]
    );
    if (plan) {
      const rows = await query(
        "SELECT id, day_index, rating, note FROM meal_reviews WHERE plan_id = $1 AND user_id = $2",
        [plan.id, user.id]
      );
      for (const r of rows) reviews[r.day_index] = { id: r.id, rating: r.rating, note: r.note };
      plan = { ...plan, created_at: plan.created_at.toISOString() };
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="dash">
        <div className="container">
          <div className="dash-head">
            <div>
              <h1>Your week of dinners</h1>
              <p className="muted">
                Tell us what&apos;s in your fridge once. We&apos;ll plan the week around it, your{" "}
                <Link href="/dashboard/profile">taste profile</Link> and how you rated past meals.
              </p>
            </div>
          </div>
          {user.is_pro ? (
            <MealPlanner initialPlan={plan} initialReviews={reviews} />
          ) : (
            <div className="panel empty">
              <h2 style={{ fontSize: "1.6rem" }}>The weekly meal planner is part of Pro</h2>
              <p>Plan a full week of dinners from what you already have, cross things off as you cook, and rate meals so the next week is even better.</p>
              <UpgradeButton>Upgrade to Pro, {formatPrice()}/mo</UpgradeButton>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
