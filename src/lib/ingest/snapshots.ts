/**
 * Snapshot capture.
 *
 * THE POINT: history not recorded as it happens cannot be reconstructed later.
 * ESPN exposes the current state, never "what the score was at 3:42pm". Every
 * feature that depends on the shape of a week — biggest comeback, blown lead,
 * live win probability, standings movement across a season — needs these rows
 * to have been written at the time.
 *
 * This is why it ships before week 1 rather than when those features are built.
 *
 * Cost control (§14.7): snapshots are written on a meaningful score change or a
 * periodic checkpoint, never on every poll. A minute-by-minute record of a
 * Sunday would be ~600 rows per matchup for no added insight.
 */
import { createServiceClient } from '@/lib/supabase/server'
import { regularSeasonOnly } from '@/lib/season/calendar'

/** A score must move by at least this much to be worth a new row. */
const SIGNIFICANT_POINTS = 3
/** ...or this much time must have passed since the last one. */
const CHECKPOINT_MS = 10 * 60_000

export interface SnapshotResult {
  matchupSnapshots: number
  standingsSnapshots: number
}

export async function captureSnapshots(seasonId: number): Promise<SnapshotResult> {
  const db = createServiceClient()
  let matchupSnapshots = 0

  // --- Live matchups: capture the shape of the game as it happens ---
  const { data: live } = await db
    .from('matchups')
    .select('id, home_score, away_score, home_projected_score, away_projected_score')
    .eq('season_id', seasonId)
    .eq('status', 'LIVE')

  for (const m of live ?? []) {
    const { data: last } = await db
      .from('matchup_snapshots')
      .select('home_score, away_score, captured_at')
      .eq('matchup_id', m.id)
      .order('captured_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    const moved = last
      ? Math.abs(Number(m.home_score) - Number(last.home_score)) >= SIGNIFICANT_POINTS ||
        Math.abs(Number(m.away_score) - Number(last.away_score)) >= SIGNIFICANT_POINTS
      : true

    const stale = last
      ? Date.now() - new Date(last.captured_at).getTime() >= CHECKPOINT_MS
      : true

    if (!moved && !stale) continue

    const { error } = await db.from('matchup_snapshots').insert({
      matchup_id: m.id,
      home_score: m.home_score,
      away_score: m.away_score,
      home_projected_score: m.home_projected_score,
      away_projected_score: m.away_projected_score,
    })
    if (!error) matchupSnapshots++
  }

  // --- Standings: one row per team per completed week ---
  // Written once per week rather than continuously: the standings only change
  // when a week finalizes, and week-over-week movement is what they are for.
  const standingsSnapshots = await captureStandingsSnapshot(seasonId)

  return { matchupSnapshots, standingsSnapshots }
}

async function captureStandingsSnapshot(seasonId: number): Promise<number> {
  const db = createServiceClient()

  const { data: season } = await db
    .from('seasons').select('regular_season_weeks, playoff_team_count')
    .eq('id', seasonId).maybeSingle()
  if (!season) return 0

  const { data: rawMatchups } = await db
    .from('matchups')
    .select('matchup_period, home_team_id, away_team_id, home_score, away_score, status')
    .eq('season_id', seasonId)

  // ⚠️ THE STANDINGS TABLE IS THE REGULAR SEASON, AND ONLY THE REGULAR SEASON.
  //
  // Every playoff-week row carries is_playoff = true, consolation games
  // included, and all of them are FINAL matchups with scores. Counted here they
  // would have written a week-14 snapshot with the quarterfinal winners on
  // 9-5 and their points-for inflated by a game that was never part of the
  // table — and a snapshot is the one thing in this system that cannot be
  // recomputed later, so it would have been wrong permanently.
  //
  // There is also no second table to record: the regular season produced one
  // final standing, and weeks 14 through 17 do not change it.
  const matchups = regularSeasonOnly(
    (rawMatchups ?? []).map((m) => ({ ...m, week: m.matchup_period })),
    { regularSeasonWeeks: season.regular_season_weeks, playoffTeamCount: season.playoff_team_count },
  )

  const finals = matchups.filter((m) => m.status === 'FINAL')
  if (finals.length === 0) return 0

  const week = finals.reduce((max, m) => Math.max(max, m.matchup_period), 0)

  // Already captured for this week? Standings do not change afterwards.
  const { count } = await db
    .from('standings_snapshots')
    .select('id', { count: 'exact', head: true })
    .eq('season_id', seasonId)
    .eq('week', week)
  if ((count ?? 0) > 0) return 0

  // Only capture once every matchup in the week is final — a partial week
  // would record a standings row that never actually existed.
  const weekGames = matchups.filter((m) => m.matchup_period === week)
  if (weekGames.some((m) => m.status !== 'FINAL')) return 0

  const totals = new Map<number, {
    wins: number; losses: number; ties: number; pf: number; pa: number
  }>()
  const bump = (id: number | null) => {
    if (id == null) return null
    if (!totals.has(id)) totals.set(id, { wins: 0, losses: 0, ties: 0, pf: 0, pa: 0 })
    return totals.get(id)!
  }

  for (const m of finals) {
    if (m.matchup_period > week) continue
    const h = bump(m.home_team_id)
    const a = bump(m.away_team_id)
    const hs = Number(m.home_score)
    const as = Number(m.away_score)
    if (h) { h.pf += hs; h.pa += as; if (hs > as) h.wins++; else if (hs < as) h.losses++; else h.ties++ }
    if (a) { a.pf += as; a.pa += hs; if (as > hs) a.wins++; else if (as < hs) a.losses++; else a.ties++ }
  }

  const ranked = [...totals.entries()]
    .map(([teamId, t]) => ({ teamId, ...t, pct: (t.wins + t.ties * 0.5) / Math.max(1, t.wins + t.losses + t.ties) }))
    .sort((x, y) => y.pct - x.pct || y.pf - x.pf)

  // ESPN's seed for the SAME moment. espn_team_standings is current-state and
  // is overwritten on every sync, so this capture — taken once, when the week
  // goes final — is the only record of where ESPN had each team that week.
  // Without it the standings page has nothing to diff its own displayed ranks
  // against, which is how its movement arrows came to be measured against a
  // different table (see the 20260922 migration).
  const { data: espnSeeds } = await db
    .from('espn_team_standings')
    .select('season_team_id, playoff_seed')
    .eq('season_id', seasonId)
  const espnSeed = new Map(
    (espnSeeds ?? [])
      .filter((e) => e.playoff_seed != null)
      .map((e) => [e.season_team_id as number, e.playoff_seed as number]),
  )

  const { data } = await db.from('standings_snapshots').insert(
    ranked.map((r, i) => ({
      season_id: seasonId,
      week,
      season_team_id: r.teamId,
      wins: r.wins,
      losses: r.losses,
      ties: r.ties,
      points_for: r.pf,
      points_against: r.pa,
      // LOCAL ordering: win% then points-for. Kept for continuity; it is NOT
      // the rank the site displays.
      seed: i + 1,
      // The authoritative rank. Null if ESPN has not been synced yet, which
      // callers must read as "no comparable table" rather than falling back.
      espn_seed: espnSeed.get(r.teamId) ?? null,
    })),
  ).select('id')

  return data?.length ?? 0
}
