# Till Midnight

[![CI](https://github.com/fatihemrederici/till-midnight/actions/workflows/ci.yml/badge.svg)](https://github.com/fatihemrederici/till-midnight/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-b07219)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4-6db33f)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)

**A swipe survival game about the small choices that kill you.** A vision shows you how you die. Now you have to reach midnight, one card at a time, while death comes back through the small choices you made hours earlier. When you die, the game shows you the exact chain of choices that killed you.

Three chapters, playable in English, Turkish and Polish, with the language switching instantly mid-game.

**[Play it in your browser](https://till-midnight.pages.dev)** Free, no sign-up, works on phones and computers. On a phone, *Add to Home Screen* opens it full screen like an app.

<p align="center">
  <img src="docs/screenshots/gameplay.webp" alt="Playing The Countdown: the title screen, the vision, waking up and the first cards" width="800">
</p>

## Contents

- [The game](#the-game)
- [Engineering highlights](#engineering-highlights)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [Tests](#tests)
- [Project structure](#project-structure)
- [Known limits](#known-limits)

## The game

Each chapter is one day. Every card is a small everyday decision, and every choice has a cost: it lowers your **Mind** or **Body**, or it quietly sets a trap. Run out of a meter and you die where you are. Step into a trap and you die hours later, at a moment that looks completely harmless.

> At 08:05 you let your flatmate use an old extension cord from the basement. At 19:00 you let him take the battery out of the beeping smoke alarm. At 20:30 you plug a friend's taco grill in behind the sofa.

The death screen then shows the case file: the time of death, what happened and every earlier choice that led there.

<p align="center">
  <img src="docs/screenshots/death-screen.png" alt="Death screen showing the chain of choices behind the death" width="820">
</p>

| Chapter | Setting | Endings | Random player survives |
| --- | --- | ---: | ---: |
| **The First Day** | A new job, a bridge, a broken lift | 25 | 8.6% |
| **The Last Flight** | A plane that burns on the runway, a night in an airport hotel | 24 | 10.8% |
| **The Countdown** | New Year's Eve, a supermarket shift and a fireworks rack on the ice | 26 | 17.5% |

Every card is a full-screen photo of the moment, like a still from a film, on a computer and on a phone. What your last choice did appears right above the next card. The phone in the story rings too: messages, calls and news alerts slide in from the top, and some of them quietly warn you about a trap. Low meters change the screen (double vision, a red haze), and at the moment of death the glass cracks and the clock stops.

<p align="center">
  <img src="docs/screenshots/chapters.png" alt="One card from each chapter on a computer" width="900">
</p>

<p align="center">
  <img src="docs/screenshots/mobile.png" alt="On a phone: a message from a friend, an incoming call and the cracked screen at the moment of death" width="720">
</p>

## Engineering highlights

### The client can't cheat: the server replays every run
The browser runs the rules itself so that every swipe reacts instantly. But when a run ends, it sends **only the list of swipes** to `POST /runs`. The server replays them with its own engine and stores the result *it* calculated. Each chapter carries a version, a fingerprint of its rules, and a run from an older version is rejected instead of being replayed under different rules.

### Two engines, one behavior
The rules exist twice: in Java (`StoryEngine.java`, the source of truth) and in TypeScript (`engine.ts`, for instant response). To keep them identical, both engines are tested against the same fixed sample of **3,000 paths per chapter**, covering every reachable ending. If one engine changes alone, its test suite fails in CI.

### Exhaustive difficulty analysis
`StoryAnalyzer` walks **every possible path** through a chapter with the real engine and reports how often a player who swipes at random reaches each ending. The newest chapter has **117 million paths**. A memoized depth-first search makes this fast: states that only differ in flags nobody reads anymore are treated as the same state, so each one is calculated only once. This key reduction fixed an out-of-memory error and is what makes chapter balancing possible. It is how each chapter is tuned to a target survival rate and a target share of meter deaths.

### Content as data, checked like code
Chapters are JSON files with no code in them. The server validates every chapter on startup and **refuses to run with a broken one**:

- every choice has a cost;
- every death has a cause set by an earlier choice;
- every trap is both set and used;
- time never goes backwards;
- every card and ending can be reached, and at least one path survives.

Missing translations and unused text are errors too. `POST /internal/validate` runs the same checks on a draft. See [docs/story-format.md](docs/story-format.md).

### AI tooling with a human in the loop
`ai-worker/` contains two Python tools:

- **Chapter drafts.** Gemini writes a chapter as structured JSON (Pydantic models). Each draft goes through three checks, cheapest first:
  1. the Java validator decides if it is playable;
  2. rule checks in Python catch things like deaths without a cause;
  3. a critic agent scores the writing.

  Problems are fed back into the next attempt, up to a fixed limit. A draft never joins the game automatically.
- **Card photos.** Scenes are generated with FLUX on Cloudflare Workers AI, then developed with Pillow into one consistent sepia film look. A person picks the final shot for every card.

### Details
- Three languages, switching instantly without a reload. The server merges each chapter's rules and translations into one object.
- Music by time of day and ambience by place, with crossfades between them (Web Audio API).
- Phone notifications written for each chapter in all three languages, with their sounds made in the browser. A test checks that each one belongs to a real card and a real flag.
- Database migrations with Flyway, and one-command local setup with `./dev.sh`.

## Architecture

```mermaid
flowchart LR
    subgraph Content
        S[("stories/<br>rules + en / tr / pl")]
    end
    subgraph Client["web/ · React + TypeScript"]
        E1[engine.ts<br>instant swipes]
    end
    subgraph Server["api/ · Spring Boot"]
        L[StoryLoader<br>+ StoryValidator]
        E2[StoryEngine<br>replays runs]
        A[StoryAnalyzer<br>every path]
    end
    DB[(PostgreSQL)]
    AI["ai-worker/ · Python<br>Gemini drafts, FLUX photos"]

    S --> L
    L -- "GET /stories/{id}" --> E1
    E1 -- "POST /runs<br>swipes only" --> E2
    E2 --> DB
    L --> A
    AI -- "POST /internal/validate" --> L
    AI -. "approved by a person" .-> S
```

More detail: [docs/architecture.md](docs/architecture.md)

## Tech stack

| Area | Tools |
| --- | --- |
| Server | Java 21, Spring Boot 4, JdbcClient, Flyway, PostgreSQL 16 |
| Client | React 19, TypeScript, Vite, Web Audio API |
| Tools | Python, Pydantic, Gemini API, Cloudflare Workers AI, Pillow |
| Testing | JUnit 5, Spring MockMvc, Vitest, pytest |
| DevOps | Docker Compose, GitHub Actions, Maven |

## Run it locally

You need Docker, Java 21 and Node 22.

```bash
./dev.sh   # starts the database, the server and the game, then opens the browser
```

Press `Ctrl + C` to stop everything. Or start each part on its own:

```bash
docker compose up -d                  # database on port 5433
cd api && ./mvnw spring-boot:run      # server on port 8080
cd web && npm install && npm run dev  # game on port 5173
```

### Demo build (no server)

The same game also runs as a static site, with no server and no database. This is the build that is published online.

```bash
cd web && npm run build:demo   # static site in web/dist
```

In this build, the chapters come from `web/public/demo/` instead of the API, and finished runs stay in the browser. After changing a chapter, start the server and refresh the exported files:

```bash
cd web && npm run export:demo
```

A test fails if the exported chapters are out of date, so the demo can't fall behind the real game. CI builds the demo on every push.

### Play analytics

The online demo counts what players do, anonymously, to see where the game loses them: how far visits get, how long each card stays on screen, which endings are reached, where runs are left halfway, whether the vision is skipped. There are no names, no cookies and no IP addresses; a random id in the browser tells visits apart, only the country code is kept, and a browser that sends Do Not Track sends nothing.

- `web/src/analytics/track.ts` batches events and sends them to `/api/track`. Only the demo build on a real host sends anything.
- `web/functions/api/track.js` (a Cloudflare Pages Function) checks each event and stores it in a D1 (SQLite) database, `web/analytics/schema.sql`.
- `web/functions/api/stats.js` answers the owner's `/stats.html` page with every figure in one request, behind a secret key.

Setup on Cloudflare: create a D1 database, run `schema.sql` in its console, bind it to the Pages project as `DB`, and add a secret `STATS_KEY`.

### API

| Request | Purpose |
| --- | --- |
| `GET /stories` | The chapters |
| `GET /stories/{id}` | One chapter with its rules and all three languages |
| `POST /runs` | Saves a finished run: `{ storyId, storyVersion, runId, playerId, choices: ["LEFT", "RIGHT"] }`. Returns the ending the server calculated and player statistics |
| `POST /internal/validate` | Checks a chapter draft and returns its analysis |

## Tests

```bash
cd api && ./mvnw test          # the database must be running
cd web && npm test
cd ai-worker && python -m pytest
```

| Suite | Covers |
| --- | --- |
| JUnit + MockMvc | The engine, chapter merging, content rules for every chapter, and the API against a real PostgreSQL |
| Vitest | The client engine against the server's sample paths, death chains, omens and music choice |
| pytest | Python chapter rules, the draft loop and the photo tool, with Gemini and Cloudflare faked |

GitHub Actions runs the API and web suites on every push and pull request, with a PostgreSQL service container.

After changing a chapter, regenerate its sample paths:

```bash
cd api && ./mvnw test -Dtest=UpdateStoryPaths -DupdateStoryPaths=true
```

## Project structure

```
stories/     Chapters as data: story.json (rules) + en/tr/pl.json (text) + images/
api/         Spring Boot server
  story/       Engine, loader, merger, validator, analyzer: pure game logic
  run/         Saving runs and reading statistics
  web/         HTTP controllers and request/response types
web/         React client
  game/        Rules and clock, no React
  analytics/   Anonymous play events (client); functions/ holds the Cloudflare side
  screens/     One file per screen
  audio/       Sound effects, music and ambience
  styles/      One file per area, plus one look per chapter
ai-worker/   Python tools for chapter drafts and card photos
docs/        Architecture and chapter format
```

## Known limits

This is a portfolio project, not a production service:

- `GET /stories/{id}` sends a chapter's rules to the browser, so a curious player can read every ending. Results are still calculated on the server.
- There are no accounts. Player ids are generated in the browser, so statistics can be inflated.
- `POST /internal/validate` is open and would need protection before going live.
- The online demo runs without the server, so it shows no shared statistics.

---

Built by **Fatih Emre Derici** · [LinkedIn](https://www.linkedin.com/in/fatihemrederici) · [GitHub](https://github.com/fatihemrederici)
