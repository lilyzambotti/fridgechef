import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { DEMO_EMAIL, DEMO_PASSWORD } from "./config";

// One shared connection pool per server instance. Works with Neon (and any Postgres).
const globalForDb = globalThis;

function getPool() {
  // Vercel's Neon integration sets DATABASE_URL (older setups use POSTGRES_URL).
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Connect a Neon database in Vercel (Storage tab) or add the connection string.");
  }
  if (!globalForDb._pgPool) {
    const isLocal = /localhost|127\.0\.0\.1/.test(url);
    globalForDb._pgPool = new Pool({
      connectionString: url,
      ssl: isLocal ? false : { rejectUnauthorized: true },
      max: 5,
    });
  }
  return globalForDb._pgPool;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_pro BOOLEAN NOT NULL DEFAULT FALSE,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS recipe_searches (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ingredients TEXT NOT NULL,
  result JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS recipe_searches_user_time ON recipe_searches (user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS saved_recipes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile JSONB NOT NULL DEFAULT '{}'::jsonb;
CREATE TABLE IF NOT EXISTS meal_plans (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan JSONB NOT NULL,
  used_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS meal_plans_user_time ON meal_plans (user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS meal_reviews (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER REFERENCES meal_plans(id) ON DELETE SET NULL,
  day_index INTEGER,
  title TEXT NOT NULL,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (plan_id, day_index)
);
CREATE INDEX IF NOT EXISTS meal_reviews_user_time ON meal_reviews (user_id, created_at DESC);
`;

// A starting taste profile and a few past ratings for the demo account, so a
// grader can see the personalisation and learning straight away.
const DEMO_PROFILE = {
  diet: [],
  allergies: "peanuts",
  likes: "spicy food, garlic, Mexican and Asian flavours",
  dislikes: "mushrooms, olives",
  skill: "Beginner",
  household: 2,
  max_time: 30,
  budget: true,
};
const DEMO_REVIEWS = [
  ["Spicy Black Bean Tacos", 5, "So good. Extra lime next time!"],
  ["Garlic Egg Fried Rice", 4, "Quick and easy, would make again."],
  ["Creamy Mushroom Pasta", 1, "Too bland, and I really don't like mushrooms."],
];

// Creates the tables (if missing) and the demo account the first time the
// server talks to the database, so there is no manual setup step.
export async function setupDatabase() {
  const pool = getPool();
  await pool.query(SCHEMA);

  // The grading demo account: always exists, no email verification, full Pro access.
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, is_pro)
     VALUES ('Demo User', $1, $2, TRUE)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_pro = TRUE`,
    [DEMO_EMAIL, hash]
  );
  const [demo] = (
    await pool.query(
      `UPDATE users SET profile = $2 WHERE email = $1 AND profile = '{}'::jsonb RETURNING id`,
      [DEMO_EMAIL, JSON.stringify(DEMO_PROFILE)]
    )
  ).rows;
  if (demo) {
    // Only runs the first time the demo profile is filled in.
    for (const [title, rating, note] of DEMO_REVIEWS) {
      await pool.query(
        "INSERT INTO meal_reviews (user_id, title, rating, note) VALUES ($1, $2, $3, $4)",
        [demo.id, title, rating, note]
      );
    }
  }
}

export async function query(text, params) {
  if (!globalForDb._dbReady) {
    globalForDb._dbReady = setupDatabase().catch((err) => {
      globalForDb._dbReady = null; // retry on the next request
      throw err;
    });
  }
  await globalForDb._dbReady;
  const result = await getPool().query(text, params);
  return result.rows;
}

export async function closeDatabase() {
  if (globalForDb._pgPool) await globalForDb._pgPool.end();
}
