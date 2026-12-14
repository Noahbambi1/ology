-- The feed Liveform Studios HQ reads (contract: studios/docs/hq-feed.md). HQ only SELECTs.

-- One row per puzzle. Filled from the game's own list of worlds by `npm run catalog`
-- (part of `npm run deploy`), never by hand.
CREATE TABLE hq_catalog (
  id         TEXT PRIMARY KEY,               -- the id the game sends in events
  kind       TEXT NOT NULL,                  -- 'puzzle'
  name       TEXT NOT NULL,
  grp        TEXT,                           -- the stage, 1 to 6
  sort       INTEGER NOT NULL DEFAULT 0,     -- order within the stage
  status     TEXT NOT NULL DEFAULT 'live',   -- live | draft | retired
  updated_at TEXT NOT NULL
);

-- Daily numbers, counted from the events table. Local development is left out.
CREATE VIEW hq_daily AS
  SELECT substr(at, 1, 10) AS day, 'players' AS metric, CAST(COUNT(DISTINCT player) AS REAL) AS value FROM events WHERE host <> 'dev' GROUP BY 1
  UNION ALL
  SELECT substr(at, 1, 10), 'launches', CAST(COUNT(*) AS REAL) FROM events WHERE host <> 'dev' AND kind = 'launch' GROUP BY 1
  UNION ALL
  SELECT substr(at, 1, 10), 'plays', CAST(COUNT(*) AS REAL) FROM events WHERE host <> 'dev' AND kind IN ('win', 'loss') GROUP BY 1
  UNION ALL
  SELECT substr(at, 1, 10), 'completions', CAST(COUNT(*) AS REAL) FROM events WHERE host <> 'dev' AND kind = 'crack' GROUP BY 1;
