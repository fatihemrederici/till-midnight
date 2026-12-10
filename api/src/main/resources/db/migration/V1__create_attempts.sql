-- Each row is one attempt. V1 in the file name is the version; Flyway runs the files in order.
CREATE TABLE attempts (
    -- The attempt's id. The browser makes it, so the same attempt is never saved twice.
    attempt_id  UUID PRIMARY KEY,
    -- The player's id. No accounts: a random value kept in the browser.
    player_id   UUID NOT NULL,
    -- The scene played.
    scene_id    TEXT NOT NULL,
    -- The day it was played. Scenes rotate, so stats are split by day.
    played_on   DATE NOT NULL,
    -- How many taps were used.
    touch_count INT NOT NULL,
    -- Was it won?
    won         BOOLEAN NOT NULL,
    -- At which second the loop ended.
    end_second  INT NOT NULL,
    -- Which disaster happened. Empty if won.
    disaster_id TEXT,
    -- When the row was created.
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Stats queries always filter by scene and day. The index speeds that up.
CREATE INDEX attempts_scene_day_idx ON attempts (scene_id, played_on);
