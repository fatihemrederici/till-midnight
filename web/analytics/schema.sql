-- Anonymous play events of the published demo, written by functions/api/track.js.
-- Run once in the Cloudflare dashboard: Storage & Databases > D1 > till-midnight-stats > Console.
-- No names and no IP addresses are stored: visitor is a random id kept in the player's browser,
-- and country is the two-letter code Cloudflare already knows for the request.

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,        -- when it happened, in milliseconds since 1970
  day TEXT NOT NULL,          -- the same day as text, 2026-12-11, for daily counts
  visitor TEXT NOT NULL,      -- random id of the browser
  session TEXT NOT NULL,      -- random id of one visit
  run TEXT,                   -- random id of one run of a chapter
  type TEXT NOT NULL,         -- session, screen, active, chapter, run, choice, death, win, ...
  chapter TEXT,
  card TEXT,
  ending TEXT,
  side TEXT,                  -- L or R
  ms INTEGER,                 -- a duration
  n INTEGER,                  -- a count or an index
  x TEXT,                     -- one short detail
  lang TEXT,
  device TEXT,                -- phone, desktop, phone-app ...
  country TEXT
);

CREATE INDEX IF NOT EXISTS events_day_type ON events (day, type);
CREATE INDEX IF NOT EXISTS events_run ON events (run);
CREATE INDEX IF NOT EXISTS events_session ON events (session);
