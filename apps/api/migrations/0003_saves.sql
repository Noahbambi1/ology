-- A backup of each player's progress, so it survives cleared browser data and can be moved
-- to another device with the save code. `player` is the random id made on the device;
-- `data` is the save (puzzle ids and counts: no name, nothing typed). See core/save.ts.
CREATE TABLE saves (
  player  TEXT PRIMARY KEY,
  code    TEXT NOT NULL UNIQUE,   -- eight characters the player can type on another device
  data    TEXT NOT NULL,
  build   TEXT NOT NULL,
  at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
