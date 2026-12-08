# The Lab Rats Fantasy League — Command Center

Private fantasy football web app layered on an ESPN league. ESPN stays the
system of record; this is the analytics, entertainment, and history layer.

## Before writing code

1. `AI-References/SOUL.md` — identity, voice, non-negotiables
2. `AI-References/MEMORY.md` — current state and blockers
3. `Product Spec – The Lab Rats Fantasy League Command Center.md` — source of truth

## Design

Follow `AI-References/STYLE-GUIDE.md`. The living version is the `/style` route,
which renders from real tokens — when the doc and the route disagree, the route
is right. Add new components to `/style` in the same commit, or the guide lies.

Tokens: `src/app/globals.css` · Primitives: `src/components/ui/primitives.tsx`

### Responsive is part of building, not a later pass

Design at 320px first — it is the constraint that bites, and everything above it
follows. Then run:

```bash
npm run test:responsive
```

It drives a real browser over **every route at five widths** and fails on
horizontal overflow, elements outside the viewport, tap targets under the floor
(24px, 44px on touch), and content hidden behind the mobile bar. Routes come
from the filesystem, so a new page is covered the moment it exists — there is
no list to update, and no reason to ever re-audit the whole site by hand.

Patterns that keep it passing:

- Small controls get `tap-target` (see `/style` §05). Pair it with `flex` or
  `inline-flex` — `min-height` does nothing to an inline box.
- Wide tables and the bracket keep their `min-w-[…]` and live inside an
  `overflow-x-auto` wrapper. The page must never scroll sideways; the table may.
- Anything fixed to the bottom pads by `env(safe-area-inset-bottom)`.

## Hard rules

- **ESPN is never called from the browser.** Server-side only, behind
  `/src/lib/espn/`. No component knows an ESPN field name.
- **The LLM computes nothing.** Standings, seeds, awards, records, and metrics
  are deterministic and unit-tested. AI is a writing layer only.
- **Never invent an ESPN schema.** Inspect the payload, save a fixture, write the
  parser, document it. Everything in `ESPN-API.md` is unverified until confirmed.
- **Secrets stay server-side.** Never `NEXT_PUBLIC_` an ESPN cookie, service-role
  key, or API key. Never log them.
- **All ingest is idempotent.** Upsert on ESPN IDs; a second run changes nothing.
- **Nothing hardcoded to this league's shape.** Team count, playoff spots, and
  season length come from configuration.
- **Migrations for every schema change.** No manual table edits.
- **No page ships that fails `npm run test:responsive`.** Phones and tablets
  are how this league actually reads the app on a Sunday.
- **ESPN failure degrades, never breaks.** Serve last-known-good data with an
  honest "last updated" timestamp.

## Priority when tradeoffs bite

Data correctness → historical durability → security → reliability → usability →
visual polish → novel features.

## Stack

Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Recharts · Vercel ·
Supabase (Postgres, Auth, Edge Functions, Realtime, pg_cron) · Resend · Zod

## Housekeeping

- Update `AI-References/MEMORY.md` at the end of every session.
- Log real decisions in `AI-References/DECISIONS.md`.
- Commit in logical increments; `main` stays deployable.
- Build against `/fixtures/` with `DEMO_MODE=true` — NFL games aren't always live.

## Gotchas that have bitten this integration

- `scoringPeriodId` (NFL week) ≠ `matchupPeriodId` (fantasy matchup). Store both.
- `statSourceId`: `0` = actual, `1` = projected. Both sit in the same array.
- Lineup slots: `20` = Bench, `21` = IR, `23` = FLEX.
- `mTransactions2` may require cookies even on a public league.
- Lineup optimization is a constrained assignment problem — greedy is wrong.
- **`matchups.is_playoff` does not mean "playoff game".** It is
  `playoffTierType !== 'NONE'`, and the consolation ladder carries a tier too.
  In the first playoff week of a 12-team league with a 6-team field it is true
  for all seven rows, of which two are quarterfinals. Ask the bracket
  (`describePlayoffWeek`), never that column alone.
- **A bye is a matchup row with a null opponent, not a 0-0 game.** Read as a
  game it scores the resting team zero, which is how the top seed came within
  one commit of winning the award for the worst score in the league.
- **Which kind of week it is comes from `src/lib/season/calendar.ts`** —
  `describeWeek(week, shape)`, derived from `regular_season_weeks`,
  `playoff_team_count` and ESPN's round lengths. Never from a remembered week
  number, and never hardcoded as "after week 13".
- **The standings table is the regular season only.** Playoff and consolation
  results arrive as FINAL matchups and silently become wins in a W-L column.
  `regularSeasonOnly()` is the filter; snapshots stop at the final regular week.

## Supabase access — CLI ONLY

**Never use the Supabase MCP tools (`mcp__supabase__*`) in this project.** They
are blocked in `.claude/settings.json`, and that block must stay.

The connected MCP is authenticated to a **different Supabase account** and points
at `jakuypixhizbyacemoxh`, an unrelated project. A stray MCP call would run
against someone else's database.

Use the Supabase CLI instead. It is linked to `fgtsewqcluffmcehqvvx`:

```bash
set -a; . ./.env.local; set +a   # loads SUPABASE_ACCESS_TOKEN
supabase migration new <name>
supabase db push
supabase gen types typescript --linked > src/types/supabase.ts
```

## GitHub

The `gh` CLI on this machine is authed as `merchyntjames`, which is **client
work**. Do not create or push this project there.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
