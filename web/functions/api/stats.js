// GET /api/stats?days=30: everything the play events say, as one JSON answer for /stats.html.
// Only for the owner: the request must carry the secret STATS_KEY in the x-stats-key header.

const QUERIES = {
  // Visitors, visits, runs and endings over the whole period.
  overview: `SELECT COUNT(DISTINCT visitor) AS visitors, COUNT(DISTINCT session) AS sessions,
      SUM(type = 'run') AS runs, SUM(type = 'death') AS deaths, SUM(type = 'win') AS wins,
      SUM(type = 'session' AND x = 'new') AS newVisitors
    FROM events WHERE day >= ?1`,
  // Visitors who came back on another day.
  returning: `SELECT COUNT(*) AS visitors FROM
      (SELECT visitor FROM events WHERE day >= ?1 GROUP BY visitor HAVING COUNT(DISTINCT day) > 1)`,
  // Time the page was really in front of the player, per visit.
  time: `SELECT AVG(total) AS avgMs, MAX(total) AS maxMs, COUNT(*) AS sessions FROM
      (SELECT session, SUM(ms) AS total FROM events WHERE day >= ?1 AND type = 'active' GROUP BY session)`,
  // Day by day.
  daily: `SELECT day, COUNT(DISTINCT visitor) AS visitors, COUNT(DISTINCT session) AS sessions,
      SUM(type = 'run') AS runs, SUM(type = 'death') AS deaths, SUM(type = 'win') AS wins,
      SUM(CASE WHEN type = 'active' THEN ms ELSE 0 END) AS activeMs
    FROM events WHERE day >= ?1 GROUP BY day ORDER BY day`,
  // How far visits get: from opening the site to surviving.
  funnel: `SELECT COUNT(DISTINCT session) AS opened,
      COUNT(DISTINCT CASE WHEN type = 'chapter' THEN session END) AS pickedChapter,
      COUNT(DISTINCT CASE WHEN type = 'vision' THEN session END) AS finishedVision,
      COUNT(DISTINCT CASE WHEN type = 'choice' THEN session END) AS madeAChoice,
      COUNT(DISTINCT CASE WHEN type IN ('death', 'win') THEN session END) AS reachedAnEnd,
      COUNT(DISTINCT CASE WHEN type = 'run' AND n >= 2 THEN session END) AS playedAgain,
      COUNT(DISTINCT CASE WHEN type = 'win' THEN session END) AS survived
    FROM events WHERE day >= ?1`,
  // Each chapter.
  chapters: `SELECT chapter, SUM(type = 'chapter') AS opens, SUM(type = 'run') AS runs,
      SUM(type = 'death') AS deaths, SUM(type = 'win') AS wins,
      AVG(CASE WHEN type IN ('death', 'win') THEN n END) AS avgCards,
      AVG(CASE WHEN type IN ('death', 'win') THEN ms END) AS avgRunMs,
      SUM(type = 'quit') AS quits, SUM(type = 'rewind') AS rewinds, SUM(type = 'restart') AS restarts,
      SUM(type = 'near-miss') AS nearMisses, SUM(type = 'timeout') AS timeouts,
      SUM(type = 'share') AS shares, SUM(type = 'deaths-list') AS deathLists
    FROM events WHERE day >= ?1 AND chapter IS NOT NULL GROUP BY chapter ORDER BY runs DESC`,
  // Runs that never reached an ending: the page was left halfway.
  abandoned: `SELECT chapter, COUNT(*) AS runs FROM
      (SELECT run, MAX(chapter) AS chapter, SUM(type IN ('death', 'win', 'quit')) AS ended
       FROM events WHERE day >= ?1 AND run IS NOT NULL GROUP BY run)
    WHERE ended = 0 GROUP BY chapter`,
  // The last card answered before a run was left halfway or through the menu.
  leftAt: `SELECT chapter, card, COUNT(*) AS runs FROM
      (SELECT e.chapter, e.card FROM events e
       JOIN (SELECT run, MAX(ts) AS last FROM events WHERE day >= ?1 AND type = 'choice' AND run IN
              (SELECT run FROM events WHERE day >= ?1 AND run IS NOT NULL GROUP BY run
               HAVING SUM(type IN ('death', 'win')) = 0)
             GROUP BY run) m
       ON e.run = m.run AND e.ts = m.last AND e.type = 'choice')
    GROUP BY chapter, card ORDER BY runs DESC LIMIT 25`,
  // How often each ending was reached.
  endings: `SELECT chapter, ending, type, COUNT(*) AS times FROM events
    WHERE day >= ?1 AND type IN ('death', 'win') GROUP BY chapter, ending, type ORDER BY chapter, times DESC`,
  // Every card: how often it was answered, how long it took, which way people went.
  cards: `SELECT chapter, card, COUNT(*) AS answers, AVG(ms) AS avgMs, SUM(side = 'L') AS lefts, MIN(n) AS position
    FROM events WHERE day >= ?1 AND type = 'choice' AND ms < 600000
    GROUP BY chapter, card ORDER BY chapter, position`,
  // Time on each screen.
  screens: `SELECT x AS screen, COUNT(*) AS views, SUM(ms) AS totalMs, AVG(ms) AS avgMs FROM events
    WHERE day >= ?1 AND type = 'screen' AND ms < 3600000 GROUP BY x ORDER BY totalMs DESC`,
  // The opening vision: watched or skipped, and how long the waking screen was read.
  vision: `SELECT chapter, x AS how, COUNT(*) AS times, AVG(ms) AS avgMs, AVG(n) AS wakeMs FROM events
    WHERE day >= ?1 AND type = 'vision' GROUP BY chapter, x`,
  // The tutorial: finished or skipped, and at which step.
  tutorial: `SELECT x AS how, COUNT(*) AS times, AVG(n) AS step FROM events
    WHERE day >= ?1 AND type = 'tutorial' GROUP BY x`,
  // Who plays: language, device, country, where they came from.
  languages: `SELECT lang AS name, COUNT(*) AS visits FROM events WHERE day >= ?1 AND type = 'session'
    GROUP BY lang ORDER BY visits DESC`,
  devices: `SELECT device AS name, COUNT(*) AS visits FROM events WHERE day >= ?1 AND type = 'session'
    GROUP BY device ORDER BY visits DESC`,
  countries: `SELECT country AS name, COUNT(*) AS visits FROM events WHERE day >= ?1 AND type = 'session'
    GROUP BY country ORDER BY visits DESC LIMIT 20`,
  referrers: `SELECT COALESCE(card, '(direct)') AS name, COUNT(*) AS visits FROM events
    WHERE day >= ?1 AND type = 'session' GROUP BY card ORDER BY visits DESC LIMIT 20`,
  switches: `SELECT x AS name, COUNT(*) AS times FROM events WHERE day >= ?1 AND type = 'language'
    GROUP BY x ORDER BY times DESC`,
};

export async function onRequestGet({ request, env }) {
  const key = request.headers.get("x-stats-key");
  if (!env.STATS_KEY || !env.DB) return new Response("Not found", { status: 404 });
  if (key !== env.STATS_KEY) return new Response("Wrong key", { status: 401 });
  const days = Math.max(1, Math.min(Number(new URL(request.url).searchParams.get("days")) || 30, 365));
  const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const names = Object.keys(QUERIES);
  const results = await env.DB.batch(names.map((name) => env.DB.prepare(QUERIES[name]).bind(since)));
  const answer = { days, since };
  names.forEach((name, i) => {
    answer[name] = results[i].results;
  });
  return new Response(JSON.stringify(answer), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
