-- One row for each report. `day` is the date it came in and nothing finer.
CREATE TABLE IF NOT EXISTS reports (
  number TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  report TEXT NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS reports_by_day ON reports (day);

-- How many reports came in on each day, for the daily limit.
CREATE TABLE IF NOT EXISTS days (
  day TEXT PRIMARY KEY,
  reports INTEGER NOT NULL
) WITHOUT ROWID;
