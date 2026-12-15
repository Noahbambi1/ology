-- Email sign-in, so one save follows a player across devices. The address itself is never
-- stored: `email` is a keyed hash of it (HMAC with the Worker's EMAIL_PEPPER secret), which
-- is all that is needed to find the same player again.
CREATE TABLE accounts (
  email   TEXT PRIMARY KEY,       -- keyed hash of the lower-cased address
  player  TEXT NOT NULL,          -- the save this address signs in to (saves.player)
  at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX accounts_player ON accounts (player);

-- A sign-in in progress: the six-digit code that was emailed, hashed, good for ten minutes
-- and five tries.
CREATE TABLE logins (
  email   TEXT PRIMARY KEY,
  code    TEXT NOT NULL,
  tries   INTEGER NOT NULL DEFAULT 0,
  sent    INTEGER NOT NULL,       -- unix seconds
  expires INTEGER NOT NULL
);
