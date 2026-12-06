"use client";

import { useState } from "react";
import RateMeal from "./RateMeal";

const DAY_OPTIONS = [3, 5, 7];

function PlanForm({ defaultPantry, onCreated, onCancel }) {
  const [pantry, setPantry] = useState(defaultPantry);
  const [days, setDays] = useState(5);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    if (!pantry.trim()) {
      setError("List the food you have this week.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pantry, days, notes }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      onCreated(data.plan);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <form className="panel" onSubmit={onSubmit}>
      <label className="field">
        <span>What food do you have this week?</span>
        <textarea
          className="textarea"
          placeholder="e.g. chicken breasts, 2 bell peppers, bag of spinach, eggs, rice, pasta, canned tomatoes, cheddar, tortillas"
          value={pantry}
          onChange={(e) => setPantry(e.target.value)}
          maxLength={2000}
        />
      </label>
      <div className="plan-form-row">
        <div className="field">
          <span>How many dinners?</span>
          <div className="segmented" role="radiogroup" aria-label="Number of dinners">
            {DAY_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={days === n}
                className={days === n ? "seg on" : "seg"}
                onClick={() => setDays(n)}
              >
                {n} days
              </button>
            ))}
          </div>
        </div>
        <label className="field" style={{ flex: 1 }}>
          <span>Anything special this week? (optional)</span>
          <input
            className="input"
            placeholder="e.g. busy Wednesday, friends over on Friday"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
          />
        </label>
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <div className="generator-actions">
        <p className="usage-note">
          {loading ? "Planning your week around your fridge and your tastes. This takes about 20–40 seconds." : "Uses your taste profile and your past ratings."}
        </p>
        <div style={{ display: "flex", gap: 10 }}>
          {onCancel && !loading && (
            <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          )}
          <button className="btn btn-accent" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" aria-hidden="true" /> Planning your week…</> : "Plan my week"}
          </button>
        </div>
      </div>
    </form>
  );
}

function MealDay({ meal, index, planId, review, onCooked, onUncooked }) {
  return (
    <article className="day">
      <div className="day-label">Day {index + 1}</div>
      <div className="day-body">
        <h3>{meal.title}</h3>
        <div className="meta">
          <span>⏱ {meal.time_minutes} min</span>
          <span>👩‍🍳 {meal.difficulty}</span>
          <span>🍽 Serves {meal.servings}</span>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: "0.94rem" }}>{meal.description}</p>
        {meal.personal_note && <p className="personal-note"><span aria-hidden="true">✨</span> {meal.personal_note}</p>}
        {meal.missing_ingredients?.length > 0 && (
          <div className="chip-row" style={{ marginTop: 10 }}>
            {meal.missing_ingredients.map((item) => <span key={item} className="chip chip-warn">Buy: {item}</span>)}
          </div>
        )}
        <details className="day-details">
          <summary>Ingredients and steps</summary>
          <h4>Ingredients</h4>
          <ul>{meal.ingredients_used.map((item, i) => <li key={i}>{item}</li>)}</ul>
          <h4>Steps</h4>
          <ol>{meal.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
        </details>
        <RateMeal
          title={meal.title}
          planId={planId}
          dayIndex={index}
          initialReview={review}
          onCooked={onCooked}
          onUncooked={onUncooked}
        />
      </div>
    </article>
  );
}

export default function MealPlanner({ initialPlan, initialReviews }) {
  const [plan, setPlan] = useState(initialPlan);
  const [reviews, setReviews] = useState(initialReviews);
  const [used, setUsed] = useState(new Set(initialPlan?.used_items || []));
  const [showForm, setShowForm] = useState(!initialPlan);
  const [prefill, setPrefill] = useState("");

  function saveUsed(next) {
    setUsed(next);
    fetch("/api/plan", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: plan.id, usedItems: [...next] }),
    });
  }

  function toggleItem(item) {
    const next = new Set(used);
    next.has(item) ? next.delete(item) : next.add(item);
    saveUsed(next);
  }

  // Cooking a meal crosses off the pantry items it used. The user can untick any they still have.
  function onCooked(index) {
    setReviews((r) => ({ ...r, [index]: true }));
    const next = new Set(used);
    for (const item of plan.plan.meals[index].pantry_items_used || []) next.add(item);
    saveUsed(next);
  }

  function onUncooked(index) {
    setReviews((r) => {
      const copy = { ...r };
      delete copy[index];
      return copy;
    });
  }

  function planAgain() {
    const left = (plan?.plan.pantry_items || []).filter((item) => !used.has(item));
    setPrefill(left.join(", "));
    setShowForm(true);
  }

  if (showForm) {
    return (
      <PlanForm
        key={prefill}
        defaultPantry={prefill}
        onCancel={plan ? () => setShowForm(false) : null}
        onCreated={(newPlan) => {
          setPlan(newPlan);
          setReviews({});
          setUsed(new Set());
          setShowForm(false);
        }}
      />
    );
  }

  const { meals, pantry_items: pantry, shopping_list: shopping, prep_tip: tip } = plan.plan;
  const cookedCount = Object.keys(reviews).length;
  const leftCount = pantry.filter((item) => !used.has(item)).length;

  return (
    <div className="planner">
      <div className="planner-main">
        <div className="progress-card">
          <div>
            <strong>{cookedCount} of {meals.length} dinners cooked</strong>
            <div className="progress"><span style={{ width: `${(cookedCount / meals.length) * 100}%` }} /></div>
          </div>
          {tip && <p className="tip"><strong>Prep tip:</strong> {tip}</p>}
        </div>
        {meals.map((meal, i) => (
          <MealDay
            key={`${plan.id}-${i}`}
            meal={meal}
            index={i}
            planId={plan.id}
            review={reviews[i] && reviews[i] !== true ? reviews[i] : null}
            onCooked={() => onCooked(i)}
            onUncooked={() => onUncooked(i)}
          />
        ))}
      </div>

      <aside className="planner-side">
        <div className="panel side-card">
          <h3>Your fridge this week</h3>
          <p className="usage-note" style={{ marginBottom: 12 }}>
            Cross off what you&apos;ve used. Cooking a meal crosses off its ingredients for you.
          </p>
          <ul className="checklist">
            {pantry.map((item) => (
              <li key={item}>
                <label className={used.has(item) ? "checked" : ""}>
                  <input type="checkbox" checked={used.has(item)} onChange={() => toggleItem(item)} />
                  <span>{item}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="usage-note" style={{ marginTop: 12 }}>{leftCount} item{leftCount === 1 ? "" : "s"} left</p>
        </div>

        {shopping.length > 0 && (
          <div className="panel side-card">
            <h3>Shopping list</h3>
            <ul className="shop-list">{shopping.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
        )}

        <div className="panel side-card">
          <h3>Done with this week?</h3>
          <p className="usage-note" style={{ marginBottom: 12 }}>Start a new plan with the food you have left.</p>
          <button type="button" className="btn btn-primary btn-block" onClick={planAgain}>Plan next week</button>
        </div>
      </aside>
    </div>
  );
}
