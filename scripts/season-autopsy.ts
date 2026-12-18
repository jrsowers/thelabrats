/**
 * The season autopsy — every deterministic fact a season-in-review needs, in
 * one pass.
 *
 * Nothing here computes anything. Every figure comes out of a tested module:
 *
 *   src/lib/standings/all-play.ts   luck, expected wins, all-play records
 *   src/lib/draft/return.ts         what each draft actually returned
 *   src/lib/lineup/efficiency.ts    how much of the roster got used
 *   src/lib/lineup/optimize.ts      the optimal lineup itself
 *   src/lib/season/calendar.ts      which weeks are the regular season
 *   src/lib/standings/compute.ts    the table, ESPN's tiebreaks included
 *
 * Run it:
 *   set -a; . ./.env.local; set +a
 *   npx tsx scripts/season-autopsy.ts [year]
 */
import { createClient } from '@supabase/supabase-js'
import { allPlayRecords, luckExtremes } from '../src/lib/standings/all-play'
import { draftReturn, pickExtremes, type ReturnPick, type RosterWeek } from '../src/lib/draft/return'
import { seasonEfficiency } from '../src/lib/lineup/efficiency'
import { optimalLineup, startingSeats } from '../src/lib/lineup/optimize'
import { regularSeasonOnly, describeWeek } from '../src/lib/season/calendar'
import { computeStandings, reconcileWithEspn } from '../src/lib/standings/compute'
import { NON_STARTER_SLOTS, LINEUP_SLOT_LABEL } from '../src/lib/espn/constants'

const n2 = (x: number) => x.toFixed(2)
const n1 = (x: number) => x.toFixed(1)
const pad = (s: unknown, w: number) => String(s).padEnd(w)
const lpad = (s: unknown, w: number) => String(s).padStart(w)
const rule = (label: string) => console.log(`\n${'='.repeat(78)}\n${label}\n${'='.repeat(78)}`)

/** PostgREST caps a select at 1,000 rows. Paging is not optional. */
async function page<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q(from, from + 999)
    if (error) throw error
    out.push(...(data ?? []))
    if (!data || data.length < 1000) return out
  }
}

async function main() {
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
  )
  const year = process.argv[2] ? Number(process.argv[2]) : null

  const seasonQuery = db.from('seasons').select('*').order('year', { ascending: false }).limit(1)
  const { data: season, error: seasonError } = year
    ? await db.from('seasons').select('*').eq('year', year).maybeSingle()
    : await seasonQuery.maybeSingle()
  if (seasonError) throw seasonError
  if (!season) throw new Error('no season')

  const shape = {
    regularSeasonWeeks: season.regular_season_weeks,
    playoffTeamCount: season.playoff_team_count,
    playoffRoundLengths: (season.playoff_round_lengths ?? undefined) as Record<string, number> | undefined,
  }
  const RS = shape.regularSeasonWeeks
  const seats = startingSeats(season.lineup_slot_counts as Record<string, number>, NON_STARTER_SLOTS)

  const teams = (await db.from('season_teams')
    .select('id, espn_team_id, team_name, franchise_id').eq('season_id', season.id)).data!
  const franchises = (await db.from('franchises').select('id, manager_name')).data!
  const managerOf = new Map(franchises.map((f) => [f.id, f.manager_name]))
  const name = new Map(teams.map((t) => [t.id, t.team_name]))
  const manager = new Map(teams.map((t) => [
    t.id,
    (managerOf.get(t.franchise_id!) ?? t.team_name).split(/\s+/)[0],
  ]))
  const teamByEspn = new Map(teams.map((t) => [t.espn_team_id, t.id]))
  const who = (id: number | null) => (id == null ? 'BYE' : `${manager.get(id)}`)

  rule(`THE LAB RATS, ${season.year} — SEASON AUTOPSY`)
  console.log(`${teams.length} teams · ${RS} regular-season weeks · ${shape.playoffTeamCount} playoff places`)
  console.log(`Round lengths ${JSON.stringify(shape.playoffRoundLengths)} · currently in matchup period ${season.current_matchup_period}`)
  console.log(`Starting seats: ${JSON.stringify(seats)} (${seats.map((s) => LINEUP_SLOT_LABEL[s] ?? s).join(', ')})`)
  console.log(`Week ${season.current_matchup_period} is ${JSON.stringify(describeWeek(season.current_matchup_period, shape))}`)

  /* ---------------------------------------------------------- matchups */
  const rawMatchups = await page<Record<string, unknown>>((a, b) => db.from('matchups')
    .select('matchup_period, home_team_id, away_team_id, home_score, away_score, status, is_playoff')
    .eq('season_id', season.id).range(a, b))
  const allGames = rawMatchups.map((m) => ({
    week: m.matchup_period as number,
    homeTeamId: m.home_team_id as number | null,
    awayTeamId: m.away_team_id as number | null,
    homeScore: Number(m.home_score ?? 0),
    awayScore: Number(m.away_score ?? 0),
    status: String(m.status),
  }))
  const regular = regularSeasonOnly(allGames, shape)

  /* ---------------------------------------------------------- the table */
  rule('FINAL REGULAR-SEASON TABLE (ESPN seeds, our arithmetic)')
  const espnStandings = (await db.from('espn_team_standings')
    .select('season_team_id, wins, losses, ties, playoff_seed, points_for, points_against, acquisitions, drops, trades, move_to_active, move_to_ir')
    .eq('season_id', season.id)).data!
  const computed = computeStandings(regular, teams.map((t) => ({ seasonTeamId: t.id, name: t.team_name })), RS)
  const table = reconcileWithEspn(computed, espnStandings.map((e) => ({
    seasonTeamId: e.season_team_id, playoffSeed: e.playoff_seed,
    wins: e.wins ?? 0, losses: e.losses ?? 0, ties: e.ties ?? 0,
  })), RS)
  console.log(`seeds from ESPN: ${table.usedEspnSeeds} · record mismatches: ${table.recordMismatches.length ? table.recordMismatches.map(who).join(', ') : 'none'}`)
  console.log(`\n${pad('#', 3)}${pad('manager', 9)}${pad('team', 25)}${lpad('W-L', 6)}${lpad('PF', 10)}${lpad('PA', 10)}  tiebreak`)
  for (const r of table.rows) {
    const e = espnStandings.find((x) => x.season_team_id === r.seasonTeamId)!
    console.log(`${pad(r.rank, 3)}${pad(manager.get(r.seasonTeamId), 9)}${pad(name.get(r.seasonTeamId), 25)}${lpad(`${r.wins}-${r.losses}`, 6)}${lpad(n2(r.pointsFor), 10)}${lpad(n2(r.pointsAgainst), 10)}  ${r.tiebreakNote ?? ''}`)
    void e
  }

  /* ---------------------------------------------------------- luck */
  rule('ALL-PLAY AND SCHEDULE LUCK (regular season only)')
  const allPlay = allPlayRecords(regular)
  const seedOf = new Map(table.rows.map((r) => [r.seasonTeamId, r.rank]))
  console.log(`${pad('manager', 9)}${lpad('seed', 5)}${lpad('W-L', 6)}${lpad('all-play', 10)}${lpad('AP%', 7)}${lpad('exp W', 7)}${lpad('luck', 7)}`)
  for (const r of allPlay) {
    const games = r.wins + r.losses + r.ties
    console.log(
      `${pad(manager.get(r.seasonTeamId), 9)}${lpad(seedOf.get(r.seasonTeamId), 5)}` +
      `${lpad(`${r.actualWins}-${r.weeksPlayed - r.actualWins}`, 6)}` +
      `${lpad(`${r.wins}-${r.losses}`, 10)}${lpad(`${(100 * r.wins / games).toFixed(1)}%`, 7)}` +
      `${lpad(n2(r.expectedWins), 7)}${lpad(`${r.luck > 0 ? '+' : ''}${n2(r.luck)}`, 7)}`,
    )
  }
  const extremes = luckExtremes(allPlay)!
  console.log(`\nLuckiest: ${who(extremes.luckiest.seasonTeamId)} (+${n2(extremes.luckiest.luck)})`)
  console.log(`Unluckiest: ${who(extremes.unluckiest.seasonTeamId)} (${n2(extremes.unluckiest.luck)})`)
  console.log(`League luck sums to ${n2(allPlay.reduce((n, r) => n + r.luck, 0))} (must be ~0)`)

  /* ---------------------------------------------------------- rosters */
  const players = await page<Record<string, unknown>>((a, b) => db.from('players')
    .select('id, espn_player_id, full_name, position, nfl_team').range(a, b))
  const playerById = new Map(players.map((p) => [p.id as number, p]))
  const idByEspn = new Map(players.map((p) => [p.espn_player_id as number, p.id as number]))

  const scoreRows = await page<Record<string, unknown>>((a, b) => db.from('player_week_scores')
    .select('player_id, season_team_id, week, actual_points, projected_points, is_starter, eligible_slots, lineup_slot_id')
    .eq('season_id', season.id).lte('week', RS).range(a, b))

  /* ---------------------------------------------------------- efficiency */
  rule('LINEUP EFFICIENCY, SEASON-LONG (weeks 1-' + RS + ')')
  const weekBuckets = new Map<string, Record<string, unknown>[]>()
  for (const row of scoreRows) {
    const k = `${row.season_team_id}:${row.week}`
    const bucket = weekBuckets.get(k)
    if (bucket) bucket.push(row)
    else weekBuckets.set(k, [row])
  }
  const efficiencyWeeks = [...weekBuckets].map(([k, rows]) => {
    const [seasonTeamId, week] = k.split(':').map(Number)
    return {
      seasonTeamId, week,
      actual: rows.filter((r) => r.is_starter).reduce((n, r) => n + Number(r.actual_points ?? 0), 0),
      roster: rows.map((r) => ({
        espnPlayerId: r.player_id as number,
        name: String(playerById.get(r.player_id as number)?.full_name ?? r.player_id),
        points: Number(r.actual_points ?? 0),
        eligibleSlots: (r.eligible_slots ?? []) as number[],
      })),
    }
  })
  const efficiency = seasonEfficiency(efficiencyWeeks, seats)
  console.log(`${pad('manager', 9)}${lpad('started', 9)}${lpad('optimal', 9)}${lpad('eff', 8)}${lpad('left', 8)}  worst week`)
  for (const e of efficiency) {
    console.log(
      `${pad(manager.get(e.seasonTeamId), 9)}${lpad(n1(e.actual), 9)}${lpad(n1(e.optimal), 9)}` +
      `${lpad(`${(100 * (e.efficiency ?? 0)).toFixed(1)}%`, 8)}${lpad(n1(e.left), 8)}` +
      `  wk ${e.worstWeek?.week} (−${n1(e.worstWeek?.left ?? 0)})`,
    )
  }

  /* ---------------------------------------------------------- bench crimes */
  rule('THE SINGLE WORST BENCH DECISIONS OF THE SEASON')
  const crimes: { team: number; week: number; left: number; started: string[]; benched: string[] }[] = []
  for (const w of efficiencyWeeks) {
    const opt = optimalLineup(w.roster, seats)
    const left = opt.total - w.actual
    if (left <= 0) continue
    const optimalIds = new Set(opt.assignments.map((a) => a.player.espnPlayerId))
    const rows = weekBuckets.get(`${w.seasonTeamId}:${w.week}`)!
    const startedIds = new Set(rows.filter((r) => r.is_starter).map((r) => r.player_id as number))
    crimes.push({
      team: w.seasonTeamId, week: w.week, left,
      benched: [...optimalIds].filter((id) => !startedIds.has(id))
        .map((id) => `${playerById.get(id)?.full_name} ${n1(w.roster.find((p) => p.espnPlayerId === id)!.points)}`),
      started: [...startedIds].filter((id) => !optimalIds.has(id))
        .map((id) => `${playerById.get(id)?.full_name} ${n1(w.roster.find((p) => p.espnPlayerId === id)?.points ?? 0)}`),
    })
  }
  for (const c of crimes.sort((a, b) => b.left - a.left).slice(0, 12)) {
    console.log(`  ${pad(manager.get(c.team), 9)} wk ${lpad(c.week, 2)} −${lpad(n1(c.left), 5)}  benched [${c.benched.join(', ')}]  started [${c.started.join(', ')}]`)
  }

  /* ---------------------------------------------------------- the draft */
  rule('WHAT EACH DRAFT ACTUALLY RETURNED')
  const picks = (await db.from('draft_picks')
    .select('overall_pick, round, round_pick, espn_team_id, espn_player_id, manager, player_name, position, pro_team, adp, league_rank, better_available, reach_slots')
    .eq('season', season.year).order('overall_pick')).data!
  const returnPicks: ReturnPick[] = picks.map((p) => ({
    manager: p.manager,
    seasonTeamId: teamByEspn.get(p.espn_team_id)!,
    playerId: p.espn_player_id == null ? null : (idByEspn.get(p.espn_player_id) ?? null),
    playerName: p.player_name ?? '(unknown)',
    position: p.position,
    overallPick: p.overall_pick,
    round: p.round,
    adp: p.adp,
  }))
  const rosterWeeks: RosterWeek[] = scoreRows.map((r) => ({
    playerId: r.player_id as number,
    seasonTeamId: r.season_team_id as number,
    week: r.week as number,
    points: Number(r.actual_points ?? 0),
    started: Boolean(r.is_starter),
  }))
  const returns = draftReturn({ picks: returnPicks, rosterWeeks, weeks: RS })
  const startedTotal = new Map(efficiency.map((e) => [e.seasonTeamId, e.actual]))
  console.log(`${pad('manager', 9)}${lpad('own pts', 9)}${lpad('% of PF', 9)}${lpad('exported', 10)}${lpad('kept', 10)}${lpad('reach', 9)}`)
  for (const r of returns) {
    const pf = startedTotal.get(r.seasonTeamId) ?? 0
    console.log(
      `${pad(r.manager, 9)}${lpad(n1(r.startedPoints), 9)}` +
      `${lpad(`${(100 * r.startedPoints / pf).toFixed(1)}%`, 9)}${lpad(n1(r.exportedPoints), 10)}` +
      `${lpad(`${r.weeksHeld}/${r.weeksPossible}`, 10)}${lpad(`${r.adpSlots > 0 ? '+' : ''}${r.adpSlots.toFixed(0)}`, 9)}`,
    )
  }

  console.log('\nEach manager\'s best and worst pick, by what it returned in his own lineup:')
  for (const r of [...returns].sort((a, b) => b.startedPoints - a.startedPoints)) {
    const best = r.perPick[0]
    const held = r.perPick.filter((p) => p.pick.round <= 6)
    const worst = held.sort((a, b) => a.startedPoints - b.startedPoints)[0]
    console.log(`  ${pad(r.manager, 9)} best: ${pad(`${best.pick.playerName} (R${best.pick.round}.${best.pick.overallPick})`, 34)} ${lpad(n1(best.startedPoints), 7)}`)
    console.log(`  ${pad('', 9)} worst early: ${pad(`${worst.pick.playerName} (R${worst.pick.round}.${worst.pick.overallPick})`, 27)} ${lpad(n1(worst.startedPoints), 7)}  held ${worst.weeksHeld} wks, exported ${n1(worst.exportedPoints)}`)
  }

  const { steals, busts } = pickExtremes(returns, { minWeeks: 2, limit: 8 })
  console.log('\nLEAGUE-WIDE STEALS (taken outside round 1, returned the most):')
  for (const s of steals) console.log(`  ${pad(s.pick.playerName, 22)} ${pad(s.pick.position, 4)} pick ${lpad(s.pick.overallPick, 3)} (R${s.pick.round}) → ${lpad(n1(s.startedPoints), 7)} for ${returns.find((r) => r.perPick.includes(s))!.manager}`)
  console.log('\nLEAGUE-WIDE BUSTS (earliest picks, lowest return):')
  for (const b of busts) console.log(`  ${pad(b.pick.playerName, 22)} ${pad(b.pick.position, 4)} pick ${lpad(b.pick.overallPick, 3)} (R${b.pick.round}) → ${lpad(n1(b.startedPoints), 7)} for ${returns.find((r) => r.perPick.includes(b))!.manager}, held ${b.weeksHeld} wks`)

  console.log('\nROUND 1, IN FULL:')
  for (const p of picks.filter((x) => x.round === 1)) {
    const detail = returns.flatMap((r) => r.perPick).find((d) => d.pick.overallPick === p.overall_pick)!
    console.log(`  ${lpad(p.overall_pick, 2)}. ${pad(p.manager, 9)}${pad(p.player_name, 22)}${pad(p.position, 4)} ADP ${lpad(n1(p.adp ?? 0), 6)} → ${lpad(n1(detail.startedPoints), 7)} started, held ${detail.weeksHeld}/${RS}`)
  }

  /* ---------------------------------------------------------- churn */
  rule('ROSTER CHURN')
  console.log(`${pad('manager', 9)}${lpad('adds', 7)}${lpad('drops', 7)}${lpad('trades', 8)}${lpad('to IR', 7)}`)
  for (const e of [...espnStandings].sort((a, b) => (b.acquisitions ?? 0) - (a.acquisitions ?? 0))) {
    console.log(`${pad(manager.get(e.season_team_id), 9)}${lpad(e.acquisitions ?? 0, 7)}${lpad(e.drops ?? 0, 7)}${lpad(e.trades ?? 0, 8)}${lpad(e.move_to_ir ?? 0, 7)}`)
  }

  /* ---------------------------------------------------------- top scorers */
  rule('EVERY TEAM\'S LEADING SCORER, AND WHERE HE CAME FROM')
  const byTeamPlayer = new Map<string, number>()
  for (const r of scoreRows) {
    if (!r.is_starter) continue
    const k = `${r.season_team_id}:${r.player_id}`
    byTeamPlayer.set(k, (byTeamPlayer.get(k) ?? 0) + Number(r.actual_points ?? 0))
  }
  const draftedBy = new Map(picks.map((p) => [`${teamByEspn.get(p.espn_team_id)}:${idByEspn.get(p.espn_player_id!)}`, p]))
  const anyPick = new Map(picks.map((p) => [idByEspn.get(p.espn_player_id!), p]))
  for (const t of teams) {
    const mine = [...byTeamPlayer].filter(([k]) => k.startsWith(`${t.id}:`))
      .sort((a, b) => b[1] - a[1]).slice(0, 3)
    console.log(`  ${pad(manager.get(t.id), 9)}`)
    for (const [k, pts] of mine) {
      const pid = Number(k.split(':')[1])
      const own = draftedBy.get(k)
      const drafted = anyPick.get(pid)
      const origin = own
        ? `drafted R${own.round} pick ${own.overall_pick}`
        : drafted
          ? `drafted by ${drafted.manager} at ${drafted.overall_pick}`
          : 'undrafted — waiver/FA'
      console.log(`    ${pad(playerById.get(pid)?.full_name, 24)}${lpad(n1(pts), 8)}   ${origin}`)
    }
  }

  /* ---------------------------------------------------------- awards */
  rule('AWARD LEDGER, ALL SEASON')
  const awards = await page<Record<string, unknown>>((a, b) => db.from('awards')
    .select('week, award_name, award_type, recipient_team_id, recipient_type, score, headline')
    .eq('season_id', season.id).lte('week', RS).range(a, b))
  const tally = new Map<string, Map<number, number>>()
  for (const a of awards) {
    if (a.recipient_team_id == null) continue
    const key = String(a.award_name)
    const inner = tally.get(key) ?? new Map<number, number>()
    inner.set(a.recipient_team_id as number, (inner.get(a.recipient_team_id as number) ?? 0) + 1)
    tally.set(key, inner)
  }
  for (const [key, inner] of [...tally].sort()) {
    const top = [...inner].sort((a, b) => b[1] - a[1])
    console.log(`  ${pad(key, 26)} ${top.map(([t, c]) => `${manager.get(t)}×${c}`).join(', ')}`)
  }

  /* ---------------------------------------------------------- postseason */
  rule('THE POSTSEASON SO FAR')
  for (const w of [...new Set(allGames.filter((g) => g.week > RS).map((g) => g.week))].sort()) {
    console.log(`\n  week ${w} (${describeWeek(w, shape).phase}):`)
    for (const g of allGames.filter((x) => x.week === w)) {
      console.log(`    ${pad(who(g.homeTeamId), 9)}${lpad(n2(g.homeScore), 8)}   vs   ${pad(who(g.awayTeamId), 9)}${lpad(n2(g.awayScore), 8)}   [${g.status}]`)
    }
  }
}

void main().catch((e) => { console.error(e); process.exit(1) })
