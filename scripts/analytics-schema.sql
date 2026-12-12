CREATE TABLE IF NOT EXISTS arcade_visits (
  visitor uuid NOT NULL,
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  PRIMARY KEY (visitor, day)
);
CREATE INDEX IF NOT EXISTS arcade_day ON arcade_visits (day);

CREATE TABLE IF NOT EXISTS arcade_runs (
  id uuid PRIMARY KEY,
  visitor uuid NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  seq integer NOT NULL,
  mode text NOT NULL,
  retry boolean NOT NULL,
  first_shift smallint NOT NULL,
  shift smallint NOT NULL,
  leg smallint NOT NULL,
  stage text NOT NULL,
  seconds integer NOT NULL,
  wave integer NOT NULL,
  outcome text NOT NULL
);
CREATE INDEX IF NOT EXISTS arcade_started ON arcade_runs (started_at);

CREATE TABLE IF NOT EXISTS arcade_clues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor uuid NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  clue text NOT NULL,
  kind text NOT NULL,
  seconds smallint NOT NULL DEFAULT 0,
  likely_read boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX IF NOT EXISTS arcade_found ON arcade_clues(visitor,clue) WHERE kind='found';
CREATE INDEX IF NOT EXISTS arcade_recorded ON arcade_clues (recorded_at);
