// POST /api/track: stores a batch of anonymous play events in the D1 database bound as DB.
// Runs as a Cloudflare Pages Function next to the published demo. Without the database it
// quietly accepts and drops everything, so the game never notices.

// The only kinds of events accepted. Anything else is ignored.
const TYPES = new Set([
  "session",
  "screen",
  "active",
  "language",
  "chapter",
  "run",
  "vision",
  "tutorial",
  "choice",
  "near-miss",
  "timeout",
  "death",
  "win",
  "rewind",
  "restart",
  "quit",
  "share",
  "deaths-list",
]);
// At most this many events in one request.
const MAX_EVENTS = 60;

// A short string, or null.
function text(value, length) {
  return typeof value === "string" && value.length > 0 ? value.slice(0, length) : null;
}
// A whole number within reason, or null.
function count(value) {
  return Number.isFinite(value) ? Math.max(0, Math.min(Math.round(value), 86_400_000)) : null;
}

export async function onRequestPost({ request, env }) {
  const done = new Response(null, { status: 204 });
  if (!env.DB) return done;
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const ctx = body && typeof body.ctx === "object" ? body.ctx : {};
  const visitor = text(ctx.visitor, 20);
  const session = text(ctx.session, 20);
  if (!visitor || !session || !Array.isArray(body.events)) return new Response(null, { status: 400 });
  const lang = text(ctx.lang, 5);
  const device = text(ctx.device, 16);
  const country = text(request.cf && request.cf.country, 2);
  const now = Date.now();
  const insert = env.DB.prepare(
    `INSERT INTO events (ts, day, visitor, session, run, type, chapter, card, ending, side, ms, n, x, lang, device, country)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)`,
  );
  const rows = body.events
    .slice(0, MAX_EVENTS)
    .filter((event) => event && TYPES.has(event.t))
    .map((event) => {
      // A clock far off on the player's side is replaced by the server's.
      const ts = Number.isFinite(event.ts) && Math.abs(event.ts - now) < 86_400_000 ? event.ts : now;
      return insert.bind(
        ts,
        new Date(ts).toISOString().slice(0, 10),
        visitor,
        session,
        text(event.r, 20),
        event.t,
        text(event.chapter, 40),
        text(event.card, 60),
        text(event.ending, 40),
        text(event.side, 1),
        count(event.ms),
        count(event.n),
        text(event.x, 40),
        lang,
        device,
        country,
      );
    });
  if (rows.length > 0) await env.DB.batch(rows);
  return done;
}
