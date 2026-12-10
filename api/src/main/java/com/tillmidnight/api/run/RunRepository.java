package com.tillmidnight.api.run;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

// All SQL about runs lives here.
@Repository
public class RunRepository {

    private final JdbcClient jdbc;

    // Spring passes the JdbcClient in itself.
    public RunRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // Saves a run. If the same runId arrives again, nothing happens; a run cannot be changed.
    public void save(SavedRun run) {
        // :name is a parameter; pasting values into the SQL by hand would open an SQL injection hole.
        jdbc.sql("""
                INSERT INTO runs (run_id, player_id, story_id, story_version, ending_id, won, cards_played)
                VALUES (:runId, :playerId, :storyId, :storyVersion, :endingId, :won, :cardsPlayed)
                ON CONFLICT (run_id) DO NOTHING
                """)
                .param("runId", run.runId())
                .param("playerId", run.playerId())
                .param("storyId", run.storyId())
                .param("storyVersion", run.storyVersion())
                .param("endingId", run.endingId())
                .param("won", run.won())
                .param("cardsPlayed", run.cardsPlayed())
                .update();
    }

    // Counts a story's stats and how many runs reached one ending.
    public StoryStats stats(String storyId, String endingId) {
        // FILTER: count only the rows that match the condition.
        return jdbc.sql("""
                SELECT COUNT(*) AS runs,
                       COUNT(DISTINCT player_id) AS players,
                       COUNT(*) FILTER (WHERE won) AS survived,
                       COUNT(*) FILTER (WHERE ending_id = :endingId) AS same_ending
                FROM runs
                WHERE story_id = :storyId
                """)
                .param("storyId", storyId)
                .param("endingId", endingId)
                // Turn the row into a StoryStats record.
                .query((row, index) -> new StoryStats(
                        row.getInt("runs"),
                        row.getInt("players"),
                        row.getInt("survived"),
                        row.getInt("same_ending")))
                // Exactly one row comes back.
                .single();
    }
}
