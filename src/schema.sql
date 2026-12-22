CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan','admin'))
);
CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS balls (
  seq BIGSERIAL PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id),
  innings INT NOT NULL,
  over_no INT NOT NULL,
  ball_no INT NOT NULL,
  batter TEXT NOT NULL,
  bowler TEXT NOT NULL,
  runs INT NOT NULL DEFAULT 0,
  extras INT NOT NULL DEFAULT 0,
  extra_type TEXT,
  wicket BOOLEAN NOT NULL DEFAULT FALSE,
  commentary TEXT
);
CREATE INDEX IF NOT EXISTS balls_match_seq ON balls (match_id, seq);
CREATE TABLE IF NOT EXISTS predictions (
  user_id INT NOT NULL REFERENCES users(id),
  match_id TEXT NOT NULL REFERENCES matches(id),
  innings INT NOT NULL,
  over_no INT NOT NULL,
  bucket TEXT NOT NULL CHECK (bucket IN ('0-5','6-10','11+')),
  points INT,
  UNIQUE (user_id, match_id, innings, over_no)
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id),
  user_id INT NOT NULL REFERENCES users(id),
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Added for the simulator. game counts each replay of the demo match.
ALTER TABLE balls ADD COLUMN IF NOT EXISTS game INT NOT NULL DEFAULT 1;
ALTER TABLE balls ADD COLUMN IF NOT EXISTS score_runs INT NOT NULL DEFAULT 0;
ALTER TABLE balls ADD COLUMN IF NOT EXISTS score_wickets INT NOT NULL DEFAULT 0;
ALTER TABLE balls ADD COLUMN IF NOT EXISTS score_balls INT NOT NULL DEFAULT 0;
ALTER TABLE balls ADD COLUMN IF NOT EXISTS target INT;
ALTER TABLE balls ADD COLUMN IF NOT EXISTS striker INT NOT NULL DEFAULT 0;
ALTER TABLE balls ADD COLUMN IF NOT EXISTS non_striker INT NOT NULL DEFAULT 1;
ALTER TABLE balls ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- One prediction per fan per over, in each replay of the demo match.
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS game INT NOT NULL DEFAULT 1;
ALTER TABLE predictions DROP CONSTRAINT IF EXISTS predictions_user_id_match_id_innings_over_no_key;
CREATE UNIQUE INDEX IF NOT EXISTS predictions_once ON predictions (user_id, match_id, game, innings, over_no);
