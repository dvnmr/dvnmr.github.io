-- Moore Electric intake ledger (Cloudflare D1, free tier).
-- One row per form submission. The email to 228mooreelectric@gmail.com
-- is the primary record; this table is the backup so nothing is ever lost.
CREATE TABLE IF NOT EXISTS submissions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT NOT NULL,
  lang        TEXT NOT NULL DEFAULT 'en',
  name        TEXT NOT NULL,
  phone       TEXT NOT NULL,
  email       TEXT NOT NULL DEFAULT '',
  town        TEXT NOT NULL,
  work_type   TEXT NOT NULL,
  urgency     TEXT NOT NULL,
  best_time   TEXT NOT NULL,
  details     TEXT NOT NULL DEFAULT '',
  photo_name  TEXT,
  photo_size  INTEGER,
  emergency   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_submissions_created ON submissions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_emergency ON submissions (emergency, created_at DESC);
