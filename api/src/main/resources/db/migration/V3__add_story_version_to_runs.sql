-- When a story's rules change, old runs are results of a different game.
-- So every run also keeps the version it was played with. Old rows have no known version.
ALTER TABLE runs ADD COLUMN story_version TEXT NOT NULL DEFAULT 'unknown';
