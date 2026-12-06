import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import ProfileForm from "@/components/ProfileForm";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { cleanProfile, getReviews, summariseReviews, DIET_OPTIONS, SKILL_OPTIONS } from "@/lib/profile";

export const metadata = { title: "Taste profile | FridgeChef" };

function Stars({ n }) {
  return (
    <span className="stars-static" aria-label={`${n} out of 5 stars`}>
      {"★".repeat(n)}<span className="stars-off">{"★".repeat(5 - n)}</span>
    </span>
  );
}

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [row] = await query("SELECT profile FROM users WHERE id = $1", [user.id]);
  const profile = cleanProfile(row?.profile || {});
  const reviews = await getReviews(user.id, 50);
  const { loved, disliked, cookedCount } = summariseReviews(reviews);

  return (
    <>
      <SiteHeader />
      <main className="dash">
        <div className="container">
          <div className="dash-head">
            <div>
              <h1>Your taste profile</h1>
              <p className="muted">Tell FridgeChef about you once. Every recipe and meal plan follows it, and it keeps learning from your ratings.</p>
            </div>
          </div>

          <div className="profile-layout">
            <ProfileForm initialProfile={profile} dietOptions={DIET_OPTIONS} skillOptions={SKILL_OPTIONS} />

            <aside className="panel learned">
              <p className="eyebrow">What FridgeChef has learned</p>
              <h2>From {cookedCount} meal{cookedCount === 1 ? "" : "s"} you cooked</h2>
              {cookedCount === 0 ? (
                <p className="muted">
                  Nothing yet. When you cook a recipe, tap &ldquo;I cooked this&rdquo; and give it stars. FridgeChef uses your
                  ratings to suggest more of what you love and less of what you don&apos;t.
                </p>
              ) : (
                <>
                  <h3>👍 More like these</h3>
                  {loved.length ? (
                    <ul className="review-list">
                      {loved.slice(0, 6).map((r) => (
                        <li key={r.id}><strong>{r.title}</strong> <Stars n={r.rating} />{r.note && <span>&ldquo;{r.note}&rdquo;</span>}</li>
                      ))}
                    </ul>
                  ) : <p className="muted">Rate a meal 4 or 5 stars and it shows up here.</p>}
                  <h3>👎 Less like these</h3>
                  {disliked.length ? (
                    <ul className="review-list">
                      {disliked.slice(0, 6).map((r) => (
                        <li key={r.id}><strong>{r.title}</strong> <Stars n={r.rating} />{r.note && <span>&ldquo;{r.note}&rdquo;</span>}</li>
                      ))}
                    </ul>
                  ) : <p className="muted">Nothing you disliked yet.</p>}
                </>
              )}
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}
