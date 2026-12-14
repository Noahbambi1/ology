-- What testers do and say. No accounts and no personal data: `player` is the random id
-- the game makes on the device.
CREATE TABLE events (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  player  TEXT    NOT NULL,
  build   TEXT    NOT NULL,
  host    TEXT    NOT NULL,   -- web | pages | ios | android | desktop | dev
  kind    TEXT    NOT NULL,   -- launch | open | win | loss | crack | leave | sandbox
  puzzle  TEXT,
  n       INTEGER,            -- win/loss: which attempt; crack: attempts it took; leave: tries this visit
  ms      INTEGER             -- leave: time spent in the puzzle
);
CREATE INDEX events_puzzle ON events (puzzle, kind);
CREATE INDEX events_player ON events (player, at);

CREATE TABLE feedback (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  player  TEXT    NOT NULL,
  build   TEXT    NOT NULL,
  host    TEXT    NOT NULL,
  puzzle  TEXT,               -- null: about the game as a whole
  feel    TEXT,               -- one of the chips, or null
  text    TEXT    NOT NULL DEFAULT ''
);
