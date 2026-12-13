CREATE TABLE IF NOT EXISTS arcade_scores (
  board text NOT NULL,
  player text NOT NULL,
  initials text NOT NULL CHECK (initials ~ '^[A-Z]{3}$'),
  score integer NOT NULL CHECK (score > 0),
  seconds integer NOT NULL DEFAULT 0,
  wave integer NOT NULL DEFAULT 0,
  posted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (board,player)
);

-- Factory records belong only to the cabinet. They're never visits, runs
-- or clue discoveries. The same twenty runs seed both Survival rankings.
WITH baselines(board,points) AS (VALUES
  ('campaign', 355000), ('shift-1', 21700), ('shift-2', 42800),
  ('shift-3', 85300), ('shift-4', 74200), ('shift-5', 98400),
  ('survival', 136000), ('survival-time', 136000)
), slots AS (
  SELECT n, factor,
    (ARRAY[286,248,211,181,169,147,123,105,93,88,76,69,60,52,48,41,37,28,25,20])[n] AS duration
  FROM unnest(ARRAY[1000,855,708,600,475,355,284,209,145,114,95,75,56,40,31,22,15,10,6,3])
    WITH ORDINALITY AS slots(factor,n)
)
INSERT INTO arcade_scores (board,player,initials,score,seconds,wave)
  SELECT board,'cabinet-' || n,'CAB',
    greatest(250 + (21-n) * 100,round(points * factor / 5000.0)::integer * 5),
    CASE WHEN board LIKE 'survival%' THEN duration ELSE 0 END,
    CASE WHEN board LIKE 'survival%' THEN 1 + duration / 20 ELSE 0 END
  FROM baselines CROSS JOIN slots
  ON CONFLICT DO NOTHING;
