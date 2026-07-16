-- =====================================================================
-- Canopy DB schema
--
-- Two tables, one relationship: a One-to-Many between beds (categories)
-- and tasks. Every constraint here is enforced by the database itself,
-- not just by application code — per the brief's own rule: the database
-- is the final source of truth, and must not blindly trust the app.
-- =====================================================================

-- beds: the "one" side of the relationship. A small, fixed set of
-- categories that tasks are filed under.
CREATE TABLE IF NOT EXISTS beds (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  slug  TEXT NOT NULL UNIQUE,          -- e.g. "deep-work" — used in the API and URLs
  label TEXT NOT NULL                  -- e.g. "Deep work" — used for display
);

-- tasks: the "many" side. Every task belongs to exactly one bed.
CREATE TABLE IF NOT EXISTS tasks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL
               CHECK (length(trim(title)) > 0 AND length(title) <= 140),
  bed_id     INTEGER NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0
               CHECK (done IN (0, 1)),           -- SQLite has no native boolean
  created_at TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (bed_id) REFERENCES beds(id)
    ON DELETE RESTRICT                            -- a bed in use can't be deleted out from under its tasks
    ON UPDATE CASCADE
);

-- Every task lookup filters or joins on bed_id — index it.
CREATE INDEX IF NOT EXISTS idx_tasks_bed_id ON tasks(bed_id);
CREATE INDEX IF NOT EXISTS idx_tasks_done   ON tasks(done);
