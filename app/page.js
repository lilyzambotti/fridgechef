import Link from "next/link";
import Image from "next/image";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { APP_NAME, FOUNDER_NAME, FREE_WEEKLY_LIMIT, formatPrice } from "@/lib/config";

import cookingFriends from "@/public/images/cooking-friends.jpg";
import cookingCouple from "@/public/images/cooking-couple.jpg";
import stirFry from "@/public/images/stir-fry.jpg";
import eggsPlate from "@/public/images/eggs-plate.jpg";
import salmonCouscous from "@/public/images/salmon-couscous.jpg";
import pumpkinSoup from "@/public/images/pumpkin-soup.jpg";
import chickpeaBowl from "@/public/images/chickpea-bowl.jpg";
import salmonBowl from "@/public/images/salmon-bowl.jpg";
import frenchToast from "@/public/images/french-toast.jpg";
import sharedTable from "@/public/images/shared-table.jpg";

const GALLERY = [
  { src: pumpkinSoup, caption: "Roasted squash soup", from: "half a squash + an onion" },
  { src: chickpeaBowl, caption: "Crispy chickpea bowl", from: "a can of chickpeas + leftover veg" },
  { src: frenchToast, caption: "Banana French toast", from: "stale bread + 2 brown bananas" },
  { src: salmonBowl, caption: "Salmon rice bowl", from: "1 salmon fillet + rice" },
  { src: eggsPlate, caption: "Big brunch plate", from: "eggs, avocado + odds and ends" },
];

const TESTIMONIALS = [
  {
    quote:
      "I told it once that I'm allergic to peanuts and hate mushrooms. I've never had to type that again, which is the difference from just asking a chatbot.",
    name: "Jordan T.",
    detail: "Sophomore, first year off the meal plan",
    initials: "JT",
  },
  {
    quote:
      "I gave a Thai curry 5 stars and a risotto 1 star. The next week's plan had two spicy dinners and zero risotto. It actually gets what I like.",
    name: "Maya R.",
    detail: "Nursing student",
    initials: "MR",
  },
  {
    quote:
      "Sunday night I type in what's left in the fridge, and I have dinners for the week. Crossing things off as I cook is weirdly satisfying.",
    name: "Sam K.",
    detail: "Living alone for the first time",
    initials: "SK",
  },
];

const STORIES = [
  {
    image: stirFry,
    alt: "Vegetables being stir-fried in a pan on a home stove",
    tag: "Saved about $180 in a month",
    title: "From takeout five nights a week to cooking five nights a week",
    body:
      "Alex was spending around $90 a week on delivery. Now a 5-day FridgeChef plan built from one grocery run costs about $35, and every recipe is under 30 minutes because that's what Alex set in the profile.",
    name: "Alex, junior",
  },
  {
    image: salmonCouscous,
    alt: "A home-cooked plate of salmon, green beans and couscous",
    tag: "Almost zero food waste",
    title: "Cooking for one without throwing half of it away",
    body:
      "Priya kept buying spinach and watching it go slimy. Her weekly plan now uses the fresh stuff in the first few dinners, and she crosses ingredients off as she goes, so she knows exactly what's left before shopping.",
    name: "Priya, first apartment",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <p className="eyebrow">Your personal AI cook, for students and first apartments</p>
              <h1>Turn what&apos;s in your fridge into dinner.</h1>
              <p className="lead">
                Snap your fridge or type what you have. {APP_NAME} plans meals around your allergies, your tastes and
                how you rated last week&apos;s dinners, so it gets better every time you cook.
              </p>
              <div className="hero-actions">
                <Link href="/signup" className="btn btn-accent">Start cooking free</Link>
                <a href="#how" className="btn btn-ghost">See how it works</a>
              </div>
              <p className="hero-note">{FREE_WEEKLY_LIMIT} free recipe searches every week. No card needed.</p>
            </div>

            <div className="hero-visual">
              <div className="hero-photo">
                <Image
                  src={cookingFriends}
                  alt="Friends laughing while cooking dinner together in a home kitchen"
                  priority
                  placeholder="blur"
                  sizes="(max-width: 900px) 100vw, 520px"
                />
              </div>
              <div className="demo-card" aria-label="Example of a FridgeChef result">
                <div className="demo-input">
                  <strong>You:</strong> eggs, spinach, half an onion, feta, leftover rice
                </div>
                <div className="demo-recipe">
                  <h3>Spinach &amp; Feta Fried Rice</h3>
                  <div className="meta"><span>⏱ 20 min</span><span>👩‍🍳 Easy</span><span>🍽 Serves 2</span></div>
                  <p className="personal-note" style={{ margin: 0 }}>
                    <span aria-hidden="true">✨</span> Garlicky like the fried rice you rated 5 stars, and peanut-free.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="section section-alt">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2>From &ldquo;nothing to eat&rdquo; to dinner in three steps</h2>
            </div>
            <div className="steps">
              <div className="step">
                <div className="step-num">1</div>
                <h3>Tell it about you, once</h3>
                <p>Allergies, diet, foods you love and hate, how long you have to cook. Your taste profile is saved, so you never repeat yourself.</p>
              </div>
              <div className="step">
                <div className="step-num">2</div>
                <h3>Show it your fridge</h3>
                <p>Type what you have or snap a photo. Get 3 recipes for tonight, or a full week of dinners that uses everything before it goes bad.</p>
              </div>
              <div className="step">
                <div className="step-num">3</div>
                <h3>Cook, rate, repeat</h3>
                <p>Tap &ldquo;I cooked this&rdquo; and give it stars. {APP_NAME} learns from every rating and gets more &ldquo;you&rdquo; each week.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Why not just a chatbot */}
        <section className="section">
          <div className="container split">
            <div className="split-photo">
              <Image
                src={cookingCouple}
                alt="Two people cooking together at the stove, reading a recipe"
                placeholder="blur"
                sizes="(max-width: 900px) 100vw, 520px"
              />
            </div>
            <div>
              <p className="eyebrow">More than a chatbot</p>
              <h2>A chatbot forgets you. {APP_NAME} remembers.</h2>
              <p className="muted">
                You could paste a fridge photo into any AI chat. But it won&apos;t know you&apos;re allergic to peanuts, that you
                hated last Tuesday&apos;s risotto, or that half your groceries are already used up.
              </p>
              <ul className="diff-list">
                <li>
                  <span className="diff-icon" aria-hidden="true">🧑‍🍳</span>
                  <div><strong>Knows your taste</strong><p>Allergies, diet, likes and dislikes are applied to every single recipe automatically.</p></div>
                </li>
                <li>
                  <span className="diff-icon" aria-hidden="true">🗓</span>
                  <div><strong>Plans your whole week</strong><p>One fridge, 3 to 7 dinners, perishables first, and one combined shopping list.</p></div>
                </li>
                <li>
                  <span className="diff-icon" aria-hidden="true">✅</span>
                  <div><strong>Tracks what&apos;s left</strong><p>Cross ingredients off as you cook, then plan next week from whatever&apos;s still in the fridge.</p></div>
                </li>
                <li>
                  <span className="diff-icon" aria-hidden="true">⭐</span>
                  <div><strong>Learns from your ratings</strong><p>Rate what you cook. Loved it? More like that. Hated it? You won&apos;t see it again.</p></div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Gallery */}
        <section className="section section-alt">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Real food, from real fridges</p>
              <h2>The kind of meals hiding in your fridge right now</h2>
            </div>
            <div className="gallery">
              {GALLERY.map((g) => (
                <figure key={g.caption} className="gallery-item">
                  <Image src={g.src} alt={g.caption} placeholder="blur" sizes="(max-width: 640px) 70vw, (max-width: 900px) 40vw, 220px" />
                  <figcaption>
                    <strong>{g.caption}</strong>
                    <span>from {g.from}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="section">
          <div className="container">
            <div className="section-head" style={{ textAlign: "center", marginInline: "auto" }}>
              <p className="eyebrow">What people say</p>
              <h2>Made for people learning to cook for themselves</h2>
            </div>
            <div className="testimonials">
              {TESTIMONIALS.map((t) => (
                <figure key={t.name} className="testimonial">
                  <div className="stars-static" aria-label="5 out of 5 stars">★★★★★</div>
                  <blockquote>&ldquo;{t.quote}&rdquo;</blockquote>
                  <figcaption>
                    <span className="t-avatar" aria-hidden="true">{t.initials}</span>
                    <span><strong>{t.name}</strong><br />{t.detail}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Success stories */}
        <section className="section section-alt">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Success stories</p>
              <h2>Less takeout. Less waste. More &ldquo;I made this.&rdquo;</h2>
            </div>
            <div className="stories">
              {STORIES.map((s) => (
                <article key={s.title} className="story">
                  <div className="story-photo">
                    <Image src={s.image} alt={s.alt} fill sizes="(max-width: 900px) 100vw, 260px" />
                  </div>
                  <div className="story-body">
                    <span className="story-tag">{s.tag}</span>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                    <p className="story-name">{s.name}</p>
                  </div>
                </article>
              ))}
            </div>
            <p className="fine-print">Testimonials and stories are illustrative examples based on the students FridgeChef is built for.</p>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="section">
          <div className="container">
            <div className="section-head" style={{ textAlign: "center", marginInline: "auto" }}>
              <p className="eyebrow">Pricing</p>
              <h2>Start free. Upgrade when you&apos;re hooked.</h2>
            </div>
            <div className="pricing">
              <div className="plan">
                <h3>Free</h3>
                <div className="price">$0</div>
                <p className="muted">Try it out, no card needed.</p>
                <ul>
                  <li>{FREE_WEEKLY_LIMIT} recipe searches per week</li>
                  <li>Text or photo input</li>
                  <li>Personal taste profile</li>
                  <li>Rate meals so it learns</li>
                </ul>
                <Link href="/signup" className="btn btn-ghost btn-block">Create free account</Link>
              </div>
              <div className="plan plan-pro">
                <h3>Pro</h3>
                <div className="price">{formatPrice()} <small>/ month</small></div>
                <p className="muted">Less than one takeout order.</p>
                <ul>
                  <li>Unlimited recipe searches</li>
                  <li>Weekly meal planner + shopping list</li>
                  <li>Cross off ingredients as you cook</li>
                  <li>Save your favourite recipes</li>
                  <li>Cancel anytime</li>
                </ul>
                <Link href="/signup?plan=pro" className="btn btn-primary btn-block">Get Pro</Link>
              </div>
            </div>
          </div>
        </section>

        {/* Founder */}
        <section className="section section-photo">
          <Image src={sharedTable} alt="" fill className="section-photo-bg" sizes="100vw" />
          <div className="container">
            <div className="founder">
              <div className="avatar" aria-hidden="true">LZ</div>
              <div>
                <p className="eyebrow">Meet the founder</p>
                <h2>{FOUNDER_NAME}</h2>
                <p>
                  {FOUNDER_NAME} built {APP_NAME} for students moving off campus and anyone cooking for themselves for the
                  first time, when it&apos;s easy to live on takeout while half the groceries go bad. The goal is simple: help people cook real
                  meals they actually like, save money and waste less food.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
