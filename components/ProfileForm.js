"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ProfileForm({ initialProfile, dietOptions, skillOptions }) {
  const router = useRouter();
  const [profile, setProfile] = useState({
    diet: [],
    allergies: "",
    likes: "",
    dislikes: "",
    skill: "",
    household: "",
    max_time: "",
    budget: false,
    ...initialProfile,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const set = (key) => (e) => setProfile((p) => ({ ...p, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const toggleDiet = (d) =>
    setProfile((p) => ({ ...p, diet: p.diet.includes(d) ? p.diet.filter((x) => x !== d) : [...p.diet, d] }));

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    setBusy(false);
    if (res.ok) {
      setMessage({ type: "success", text: "Saved. Every recipe and meal plan will now follow this." });
      router.refresh();
    } else {
      setMessage({ type: "error", text: "Couldn't save. Please try again." });
    }
  }

  return (
    <form className="panel" onSubmit={onSubmit}>
      <label className="field">
        <span>Allergies</span>
        <input className="input" placeholder="e.g. peanuts, shellfish" value={profile.allergies} onChange={set("allergies")} maxLength={300} />
      </label>

      <div className="field">
        <span>Diet</span>
        <div className="chip-picker">
          {dietOptions.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={profile.diet.includes(d)}
              className={profile.diet.includes(d) ? "pick on" : "pick"}
              onClick={() => toggleDiet(d)}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>Foods and flavours you love</span>
        <input className="input" placeholder="e.g. spicy food, pasta, Mexican, lots of garlic" value={profile.likes} onChange={set("likes")} maxLength={300} />
      </label>
      <label className="field">
        <span>Foods you don&apos;t like</span>
        <input className="input" placeholder="e.g. mushrooms, olives, fish" value={profile.dislikes} onChange={set("dislikes")} maxLength={300} />
      </label>

      <div className="profile-grid">
        <label className="field">
          <span>Cooking skill</span>
          <select className="input" value={profile.skill} onChange={set("skill")}>
            <option value="">Choose…</option>
            {skillOptions.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Cooking for</span>
          <select className="input" value={profile.household ?? ""} onChange={set("household")}>
            <option value="">Choose…</option>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} {n === 1 ? "person" : "people"}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Max time per meal</span>
          <select className="input" value={profile.max_time ?? ""} onChange={set("max_time")}>
            <option value="">No limit</option>
            {[15, 20, 30, 45, 60].map((n) => <option key={n} value={n}>{n} minutes</option>)}
          </select>
        </label>
      </div>

      <label className="check-row">
        <input type="checkbox" checked={profile.budget} onChange={set("budget")} />
        <span>I&apos;m on a tight budget, so keep extra shopping cheap</span>
      </label>

      {message && <div className={`alert alert-${message.type}`} role="status" style={{ marginTop: 16 }}>{message.text}</div>}
      <div className="generator-actions">
        <p className="usage-note">Always double-check labels if you have a serious allergy.</p>
        <button className="btn btn-accent" type="submit" disabled={busy}>{busy ? "Saving…" : "Save my profile"}</button>
      </div>
    </form>
  );
}
