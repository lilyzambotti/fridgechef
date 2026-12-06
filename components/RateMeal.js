"use client";

import { useState } from "react";

// "I cooked this" + star rating + comment. FridgeChef learns from what's saved here.
export default function RateMeal({ title, planId = null, dayIndex = null, initialReview = null, onCooked, onUncooked }) {
  const [review, setReview] = useState(initialReview);
  const [rating, setRating] = useState(initialReview?.rating || 0);
  const [hover, setHover] = useState(0);
  const [note, setNote] = useState(initialReview?.note || "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(Boolean(initialReview?.rating));
  const [error, setError] = useState("");

  async function send(body) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, planId, dayIndex, ...body }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Couldn't save. Please try again.");
      return null;
    }
    return data.id;
  }

  async function markCooked() {
    const id = await send({});
    if (id) {
      setReview({ id });
      onCooked?.();
    }
  }

  async function saveRating() {
    if (!rating) {
      setError("Pick 1 to 5 stars first.");
      return;
    }
    const id = await send({ id: review.id, rating, note });
    if (id) setSaved(true);
  }

  async function undo() {
    setBusy(true);
    await fetch(`/api/reviews?id=${review.id}`, { method: "DELETE" });
    setBusy(false);
    setReview(null);
    setRating(0);
    setNote("");
    setSaved(false);
    onUncooked?.();
  }

  if (!review) {
    return (
      <div className="rate">
        <button type="button" className="btn btn-ghost btn-small" onClick={markCooked} disabled={busy}>
          ✓ I cooked this
        </button>
        {error && <p className="rate-error">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rate rate-open">
      <div className="rate-head">
        <span className="rate-done">✓ Cooked</span>
        <button type="button" className="link-button" onClick={undo} disabled={busy}>Undo</button>
      </div>
      {saved ? (
        <div className="rate-saved">
          <span className="stars-static" aria-label={`${rating} out of 5 stars`}>
            {"★".repeat(rating)}<span className="stars-off">{"★".repeat(5 - rating)}</span>
          </span>
          {note && <p>&ldquo;{note}&rdquo;</p>}
          <p className="rate-learned">FridgeChef will remember this for your next recipes.</p>
          <button type="button" className="link-button" onClick={() => setSaved(false)}>Edit rating</button>
        </div>
      ) : (
        <>
          <p className="rate-q">How was it?</p>
          <div className="stars" role="radiogroup" aria-label="Rate this meal" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                className={(hover || rating) >= n ? "star on" : "star"}
                onMouseEnter={() => setHover(n)}
                onClick={() => setRating(n)}
              >
                ★
              </button>
            ))}
          </div>
          <input
            className="input input-small"
            placeholder="What did you think? e.g. too spicy, more garlic next time"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
          />
          <button type="button" className="btn btn-primary btn-small" onClick={saveRating} disabled={busy}>
            Save rating
          </button>
        </>
      )}
      {error && <p className="rate-error">{error}</p>}
    </div>
  );
}
