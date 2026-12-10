-- The game became a card game: the old attempts table is no longer used.
DROP TABLE attempts;

-- Each row is a played run: a player started a story and reached an ending.
CREATE TABLE runs (
    -- The run's id. The browser makes it, so the same run is never saved twice.
    run_id       UUID PRIMARY KEY,
    -- The player's id. No accounts: a random value kept in the browser.
    player_id    UUID NOT NULL,
    -- The story played.
    story_id     TEXT NOT NULL,
    -- The ending reached. Worked out by the server, not taken from the browser.
    ending_id    TEXT NOT NULL,
    -- Did the player survive?
    won          BOOLEAN NOT NULL,
    -- How many cards were played.
    cards_played INT NOT NULL,
    -- When the row was created.
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Stats queries filter by story. The index speeds that up.
CREATE INDEX runs_story_idx ON runs (story_id, ending_id);
