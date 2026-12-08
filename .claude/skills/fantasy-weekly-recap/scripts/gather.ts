/**
 * Everything the weekly recap needs from the league, in one pass.
 *
 *   set -a; . ./.env.local; set +a
 *   npx tsx .claude/skills/fantasy-weekly-recap/scripts/gather.ts <week>
 *
 * Read-only. The recap is written from this output plus researched NFL news —
 * never from memory, and never from numbers invented to fit a joke.
 */
import { createClient } from '@supabase/supabase-js'
import { notesForWeek } from '../../../../src/content/league-notes'
import { buildPlayoffPicture } from '../../../../src/lib/standings/playoff-picture'
import type { StandingsRow } from '../../../../src/lib/standings/compute'
import { describeWeek, type SeasonShape } from '../../../../src/lib/season/calendar'
import {
  describePlayoffWeek, type PlayedGame, type Seed,
} from '../../../../src/lib/playoffs/bracket'

const WEEK = Number(process.argv[2] ?? 1)

async function main() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!)
  const { data: season } = await db.from('seasons')
    .select('id, year, regular_season_weeks, playoff_team_count, playoff_round_lengths')
    .order('year', { ascending: false }).limit(1).maybeSingle()
  const seasonId = season!.id

  // ---- which KIND of week this is ----
  // Read before anything else, because it decides which article is being
  // written. Everything downstream — the scoreboard, the forecast, the whole
  // structure — branches here rather than on somebody remembering in December
  // that the regular season ended.
  const shape: SeasonShape = {
    regularSeasonWeeks: season!.regular_season_weeks,
    playoffTeamCount: season!.playoff_team_count,
    playoffRoundLengths: (season!.playoff_round_lengths ?? {}) as Record<string, number>,
  }
  const ctx = describeWeek(WEEK, shape)

  const { data: teams } = await db.from('season_teams')
    .select('id, team_name, franchises ( manager_name )').eq('season_id', seasonId)
  const label = new Map((teams ?? []).map((t) => {
    const f = t.franchises as unknown as { manager_name: string } | null
    return [t.id, `${t.team_name} (${f?.manager_name ?? '?'})`]
  }))
  const first = new Map((teams ?? []).map((t) => {
    const f = t.franchises as unknown as { manager_name: string } | null
    return [t.id, (f?.manager_name ?? '').split(' ')[0]]
  }))


  // ---- human notes ----
  // Things no query can find: a quarterback kneeling instead of scoring, a
  // starter rested at half time. Printed first and loudly, because the whole
  // reason this file exists is that somebody noticed something the pipeline
  // structurally cannot.
  const notes = notesForWeek(season!.year as number, WEEK)
  if (notes.length > 0) {
    console.log('\n\u2605 LEAGUE NOTES \u2014 human observations, read before writing\n')
    for (const n of notes) {
      console.log(`  [${n.source}] ${n.note.replace(/\n/g, '\n      ')}`)
      console.log(n.verified
        ? `      verified: ${n.verified}\n`
        : '      \u26a0\ufe0f  NOT VERIFIED \u2014 research before using\n')
    }
  }

  // Every matchup of the season: the bracket cannot be resolved from one week,
  // because who is alive in round three depends on rounds one and two.
  const { data: allMatchups } = await db.from('matchups')
    .select('week, home_team_id, away_team_id, home_score, away_score, status')
    .eq('season_id', seasonId).order('week').order('espn_matchup_id')
  const played: PlayedGame[] = (allMatchups ?? []).map((x) => ({
    week: x.week as number,
    homeTeamId: x.home_team_id, awayTeamId: x.away_team_id,
    homeScore: Number(x.home_score), awayScore: Number(x.away_score),
    status: x.status as string,
  }))
  const m = played.filter((x) => x.week === WEEK)

  // Final regular-season seeds. Taken from the snapshot of the last regular
  // week rather than the live ESPN table, because espn_team_standings is
  // current-state and is overwritten on every sync — the seeds the bracket was
  // drawn from have to be the ones that existed when it was drawn.
  const { data: finalTable } = await db.from('standings_snapshots')
    .select('season_team_id, espn_seed')
    .eq('season_id', seasonId).eq('week', shape.regularSeasonWeeks)
  let seeds: Seed[] = (finalTable ?? [])
    .filter((r) => r.espn_seed != null)
    .map((r) => ({ seed: r.espn_seed as number, seasonTeamId: r.season_team_id as number }))
    .sort((a, b) => a.seed - b.seed)
  if (seeds.length === 0) {
    const { data: live } = await db.from('espn_team_standings')
      .select('season_team_id, playoff_seed').eq('season_id', seasonId)
    seeds = (live ?? [])
      .filter((r) => r.playoff_seed != null)
      .map((r) => ({ seed: r.playoff_seed as number, seasonTeamId: r.season_team_id as number }))
      .sort((a, b) => a.seed - b.seed)
  }
  const seedOf = new Map(seeds.map((s) => [s.seasonTeamId, s.seed]))

  const playoff = ctx.phase === 'PLAYOFFS'
    ? describePlayoffWeek(WEEK, shape, seeds, played, m)
    : null

  // ------------------------------------------------------------ what this is
  console.log(`=== WEEK ${WEEK} — ${ctx.phase} ===\n`)
  if (ctx.phase === 'PLAYOFFS' && playoff) {
    const r = ctx.round!
    console.log(`⚑ THIS IS A PLAYOFF RECAP. It is a different article from the`)
    console.log(`  thirteen before it. READ references/playoffs.md BEFORE WRITING.\n`)
    console.log(`  Round ${r.round} of ${ctx.totalRounds}: ${r.name}`
      + (r.weekEnd > r.week ? `, weeks ${r.week}–${r.weekEnd}` : `, week ${r.week}`))
    if (r.weekEnd > r.week) {
      console.log(`  Week ${ctx.weekOfRound} of ${r.weekEnd - r.week + 1} in the round — `
        + (ctx.decidesRound
          ? 'this is the week it is decided.'
          : 'NOTHING IS DECIDED THIS WEEK. A lead is a lead, not a trophy.'))
    }
    console.log(`  Alive in the bracket: ${playoff.aliveTeamIds.length} `
      + `(${playoff.aliveTeamIds.map((id) => first.get(id)).join(', ')})`)
    if (playoff.knockedOutTeamIds.length > 0) {
      console.log(`  Knocked out of the bracket: `
        + `${playoff.knockedOutTeamIds.map((id) => first.get(id)).join(', ')}`)
    }
    if (playoff.consolationTeamIds.length > 0) {
      console.log(`  Never in the field, playing consolation: `
        + `${playoff.consolationTeamIds.map((id) => first.get(id)).join(', ')}`)
    }
    console.log()
  } else if (ctx.phase === 'REGULAR') {
    console.log(`  Regular season, week ${WEEK} of ${shape.regularSeasonWeeks}.`
      + ` ${Math.max(0, shape.regularSeasonWeeks - WEEK)} to go.\n`)
  } else {
    console.log(`  ⚠️  Week ${WEEK} is outside the season `
      + `(regular season ends ${shape.regularSeasonWeeks}, postseason ends ${ctx.finalWeek}).`)
    console.log(`  There is no week to recap. Check the week argument before writing anything.\n`)
  }

  const describe = (x: PlayedGame) => {
    const h = Number(x.homeScore), a = Number(x.awayScore)
    const margin = Math.abs(h - a).toFixed(1)
    const away = x.awayTeamId == null ? '— bye —' : label.get(x.awayTeamId)!
    return `${label.get(x.homeTeamId!)!.padEnd(38)} ${h.toFixed(1).padStart(6)} - `
      + `${a.toFixed(1).padEnd(6)} ${away.padEnd(38)} (by ${margin}) ${x.status}`
  }

  if (playoff) {
    // ⚠️ A PLAYOFF WEEK IS MOSTLY NOT THE PLAYOFFS. In this league's shape,
    // week 14 is two quarterfinals, two byes and three consolation games, and
    // matchups.is_playoff is TRUE for all seven of them — it comes from ESPN's
    // playoffTierType, and the consolation ladder carries a tier too. A recap
    // that treats the board as one scoreboard reports a toilet-bowl win as a
    // playoff result.
    const kind = (k: string) => playoff.games.filter((g) => g.kind === k)
    console.log(`THE BRACKET — ${playoff.round.name}. THESE ARE THE ONLY GAMES THAT MATTER.`)
    for (const g of kind('BRACKET')) {
      console.log('  ' + describe(g as unknown as PlayedGame))
      console.log(`      ${g.label} — the winner plays for ${g.atStake}`)
    }
    const byes = kind('BYE')
    if (byes.length > 0) {
      console.log(`\nBYES — resting, not playing. A bye is NOT a 0-0 game.`)
      for (const g of byes) {
        console.log(`  ${label.get(g.homeTeamId)} `
          + `(${seedOf.get(g.homeTeamId) ?? '?'} seed)${g.inBracket ? '' : ' — outside the field'}`)
      }
    }
    const con = kind('CONSOLATION')
    if (con.length > 0) {
      console.log(`\nCONSOLATION — decides nothing. Worth a paragraph at most, and never`)
      console.log(`  written as a playoff game. Seeding and pride only.`)
      for (const g of con) console.log('  ' + describe(g as unknown as PlayedGame))
    }
  } else {
    console.log('MATCHUPS')
    for (const x of m) console.log('  ' + describe(x))
  }

  const { data: awards } = await db.from('awards')
    .select('award_type, award_name, recipient_team_id, score, headline, supporting_stats')
    .eq('season_id', seasonId).eq('week', WEEK).order('id')
  // In a playoff week an award can land on a manager who was eliminated in
  // November. That is good material and a trap in equal measure: the week's
  // highest score meaning nothing is a story, and reporting it as a playoff
  // performance is simply false. The tag says which.
  const standing = (teamId: number): string => {
    if (!playoff) return ''
    if (playoff.aliveTeamIds.includes(teamId)) return ' [alive]'
    if (playoff.knockedOutTeamIds.includes(teamId)) return ' [knocked out]'
    return ' [consolation]'
  }
  console.log(`\nAWARDS — the engine already found the week's stories. Do not contradict these.`)
  for (const a of (awards ?? []).filter((x) => !x.award_type.startsWith('position_king_'))) {
    console.log(`  ${a.award_name.padEnd(24)} `
      + `${(String(label.get(a.recipient_team_id!)) + standing(a.recipient_team_id!)).padEnd(52)} `
      + `${a.headline}`)
  }
  console.log('\nPOSITION KINGS')
  for (const a of (awards ?? []).filter((x) => x.award_type.startsWith('position_king_'))) {
    const e = a.supporting_stats as { position?: string }
    console.log(`  ${String(e.position).padEnd(6)} ${a.headline?.padEnd(34)} ${label.get(a.recipient_team_id!)}`)
  }

  const { data: s } = await db.from('player_week_scores')
    .select('season_team_id, is_starter, lineup_slot, actual_points, projected_points, players ( full_name, position, nfl_team )')
    .eq('season_id', seasonId).eq('week', WEEK)
  type R = { season_team_id: number; is_starter: boolean; lineup_slot: string
    actual_points: number | null; projected_points: number | null
    players: { full_name: string; position: string; nfl_team: string } }
  const rows = (s ?? []) as unknown as R[]
  const line = (r: R) =>
    `${Number(r.actual_points).toFixed(1).padStart(6)} (proj ${Number(r.projected_points ?? 0).toFixed(1).padStart(5)})  ` +
    `${r.players.full_name.padEnd(22)} ${r.players.position.padEnd(5)} ${r.players.nfl_team.padEnd(4)} ${first.get(r.season_team_id)}`

  console.log('\nTOP STARTERS')
  rows.filter((r) => r.is_starter && r.actual_points != null)
    .sort((a, b) => Number(b.actual_points) - Number(a.actual_points)).slice(0, 12)
    .forEach((r) => console.log('  ' + line(r)))

  console.log('\nBUSTS (projected 12+, delivered under 6)')
  rows.filter((r) => r.is_starter && r.actual_points != null
      && Number(r.projected_points ?? 0) >= 12 && Number(r.actual_points) < 6)
    .sort((a, b) => Number(a.actual_points) - Number(b.actual_points))
    .forEach((r) => console.log('  ' + line(r)))

  console.log('\nBENCH SCORES OVER 15 — the "what were you thinking" list')
  rows.filter((r) => !r.is_starter && r.lineup_slot !== 'IR' && Number(r.actual_points ?? 0) > 15)
    .sort((a, b) => Number(b.actual_points) - Number(a.actual_points))
    .forEach((r) => console.log('  ' + line(r)))

  // ---------------------------------------------------------------- byes
  // ⚠️ READ THIS BEFORE WRITING A PREDICTION. Week 4 predicted that a kicker
  // "does not survive the week" while his team was on bye — a 0.00 projection
  // before a ball was kicked, down from 8.35. He was leaving that lineup no
  // matter what he had done. It would have been collected as a hit.
  //
  // A rostered player with a 0.00 projection for the week AHEAD is on bye.
  // Absence from the table is not the signal; the projection is, because the
  // roster row exists either way.
  const { data: next } = await db.from('player_week_scores')
    .select('season_team_id, is_starter, projected_points, players ( full_name, position, nfl_team )')
    .eq('season_id', seasonId).eq('week', WEEK + 1)
  //
  // A 0.00 projection alone is not enough — a deep bench player or a free agent
  // can carry one on a normal week. An NFL team is on bye when EVERY rostered
  // player of theirs projects zero, which no ordinary week produces.
  const nextRows = (next ?? []) as unknown as R[]
  const byTeam = new Map<string, { n: number; zero: number }>()
  for (const r of nextRows) {
    const k = r.players.nfl_team
    const acc = byTeam.get(k) ?? { n: 0, zero: 0 }
    acc.n += 1
    if (Number(r.projected_points ?? 0) === 0) acc.zero += 1
    byTeam.set(k, acc)
  }
  const onBye = new Set(
    [...byTeam.entries()]
      .filter(([team, a]) => team !== 'FA' && a.n > 0 && a.n === a.zero)
      .map(([team]) => team),
  )
  const byes = nextRows.filter((r) => onBye.has(r.players.nfl_team))
  if (byes.length > 0) {
    console.log(`\nON BYE IN WEEK ${WEEK + 1}: ${[...onBye].sort().join(', ')}`)
    console.log('  Anything you predict about these is forced by the schedule, not predicted.')
    for (const r of byes.sort((a, b) =>
      a.players.nfl_team.localeCompare(b.players.nfl_team)
      || Number(b.is_starter) - Number(a.is_starter))) {
      console.log(
        `  ${r.players.full_name.padEnd(22)} ${r.players.position.padEnd(5)} ` +
        `${r.players.nfl_team.padEnd(4)} ${r.is_starter ? 'STARTING' : 'bench   '} ` +
        `${first.get(r.season_team_id)}`)
    }
  }

  const { data: t } = await db.from('transactions')
    .select('transaction_type, season_team_id, transaction_items ( action, from_team_id, to_team_id, players ( full_name ) )')
    .eq('season_id', seasonId).eq('week', WEEK).eq('status', 'EXECUTED')
    .neq('transaction_type', 'DRAFT').neq('transaction_type', 'LINEUP')
  console.log('\nROSTER MOVES')
  for (const x of t ?? []) {
    const r = x as unknown as { transaction_type: string; season_team_id: number
      transaction_items: { action: string; from_team_id: number | null
        to_team_id: number | null; players: { full_name: string } | null }[] | null }
    // A TRADE's items are all action 'TRADE' and point BOTH ways — reading the
    // action alone renders every side of a two-for-two as a drop, which is how
    // a perfectly even deal first showed up here as one manager giving away
    // four players for nothing.
    const who = (r.transaction_items ?? [])
      .map((i) => {
        const gained = i.action === 'ADD' || i.to_team_id === r.season_team_id
        return `${gained ? '+' : '-'}${i.players?.full_name ?? '?'}`
      })
      .join(' ')
    console.log(`  ${String(first.get(r.season_team_id)).padEnd(10)} ${r.transaction_type.padEnd(12)} ${who}`)
  }

  // ---- playoff picture ----
  // Feeds the recap's Playoff Forecast section. Every number here is computed
  // or comes from ESPN; the recap writes prose ABOUT these and does not
  // produce a seventh figure of its own.
  const { data: cfg } = await db.from('seasons')
    .select('regular_season_weeks, playoff_team_count').eq('id', seasonId).maybeSingle()
  const { data: snaps } = await db.from('standings_snapshots')
    .select('season_team_id, espn_seed, wins, losses, ties, points_for, points_against')
    .eq('season_id', seasonId).eq('week', WEEK)
  const { data: espn } = await db.from('espn_team_standings')
    .select('season_team_id, playoff_odds, playoff_clinch, eliminated').eq('season_id', seasonId)

  if (ctx.phase === 'REGULAR' && cfg && (snaps ?? []).length > 0) {
    const rows: StandingsRow[] = (snaps ?? []).map((r) => ({
      seasonTeamId: r.season_team_id as number,
      rank: r.espn_seed as number,
      wins: r.wins as number, losses: r.losses as number, ties: (r.ties ?? 0) as number,
      pointsFor: Number(r.points_for), pointsAgainst: Number(r.points_against),
      streak: null,
      gamesPlayed: (r.wins as number) + (r.losses as number) + ((r.ties ?? 0) as number),
      winPct: 0, tiebreakNote: null, tiebreakKind: null,
    })).filter((r) => r.rank != null)

    const odds = new Map<number, number | null>(
      (espn ?? []).map((e) => [e.season_team_id as number,
        e.playoff_odds == null ? null : Number(e.playoff_odds)]),
    )
    const pic = buildPlayoffPicture(rows, {
      throughWeek: WEEK,
      regularSeasonWeeks: cfg.regular_season_weeks as number,
      playoffSpots: cfg.playoff_team_count as number,
      espnOdds: odds,
    })

    console.log(`\nPLAYOFF PICTURE — ${pic.playoffSpots} places, ${pic.weeksRemaining} week(s) left`)
    console.log('  Write prose about these. Do not compute a new number.')
    console.log('  seed  manager    rec     status      ESPN%   GB cut  magic  own fate')
    for (const t of pic.teams) {
      const gb = t.gamesBackOfCut
      console.log(
        `  ${String(t.seed).padStart(4)}  ${String(first.get(t.seasonTeamId)).padEnd(10)} ` +
        `${`${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ''}`.padEnd(7)} ` +
        `${t.status.padEnd(11)} ` +
        `${(t.espnOdds == null ? '  —  ' : `${(t.espnOdds * 100).toFixed(1)}%`).padStart(6)} ` +
        `${(gb > 0 ? `+${gb}` : String(gb)).padStart(7)} ` +
        `${(t.magicNumber == null ? '  —' : String(t.magicNumber)).padStart(6)}  ` +
        `${t.controlsOwnFate ? 'yes' : 'no'}`,
      )
      if (t.seed === pic.playoffSpots) console.log('  ' + '-'.repeat(66) + '  <- cut line')
    }
    console.log('\n  CLINCHED and ELIMINATED are mathematically settled. IN and BUBBLE are')
    console.log('  only where they sit today. ESPN% is ESPN\u2019s own simulation and is the ONLY')
    console.log('  probability here — a 4% team is not out, and must not be written as out.')
    console.log('  magic = extra wins that guarantee a place. "—" means no number of wins')
    console.log('  guarantees it, which covers dead teams AND live teams who need help;')
    console.log('  read the status column to tell those two apart.')
  }

  // ---- bracket state ----
  // The playoff-week replacement for the forecast. There is no cut line and no
  // magic number in the postseason; there is a bracket, and the only questions
  // are who is still in it and who they play next.
  if (playoff) {
    console.log(`\nTHE BRACKET SO FAR — replaces the Playoff Forecast. No cut line, no`)
    console.log(`  magic numbers, no ESPN odds. The regular season is over and those`)
    console.log(`  numbers no longer describe anything.`)
    for (const r of playoff.rounds) {
      const span = r.weekEnd > r.week ? `weeks ${r.week}–${r.weekEnd}` : `week ${r.week}`
      const marker = r.round === playoff.round.round ? '  <- this week' : ''
      console.log(`\n  ${r.name} (${span})${marker}`)
      for (const g of r.games) {
        const side = (slotTeamId: number | null, seed: number | null, ph: string | null) =>
          slotTeamId != null
            ? `${seed ?? '?'} ${first.get(slotTeamId) ?? '?'}`
            : (ph ?? 'TBD')
        const home = side(g.home.seasonTeamId, g.home.seed, g.home.placeholder)
        const away = side(g.away.seasonTeamId, g.away.seed, g.away.placeholder)
        const score = g.homeScore == null
          ? ''
          : `  ${g.homeScore.toFixed(2)} - ${g.awayScore!.toFixed(2)} (${g.status})`
        const won = g.winnerSeasonTeamId != null
          ? `  → ${first.get(g.winnerSeasonTeamId)} advances`
          : ''
        console.log(`    ${home.padEnd(16)} vs ${away.padEnd(16)}${score}${won}`)
      }
      for (const b of r.byes) {
        console.log(`    ${b.seed} ${first.get(b.seasonTeamId)} — bye`)
      }
    }

    // ---- the record that is now fixed ----
    // The regular-season table stops moving at the final whistle of week N.
    // Printed here so the recap can refer to seeds and records without
    // reaching for a standings query that no longer changes.
    console.log(`\nFINAL REGULAR-SEASON TABLE — settled, and the source of every seed`)
    const { data: espnNow } = await db.from('espn_team_standings')
      .select('season_team_id, wins, losses, ties, points_for').eq('season_id', seasonId)
    const recordOf = new Map((espnNow ?? []).map((e) => [e.season_team_id as number, e]))
    for (const sd of seeds) {
      const e = recordOf.get(sd.seasonTeamId)
      const rec = e ? `${e.wins}-${e.losses}${e.ties ? `-${e.ties}` : ''}` : '?'
      const inField = sd.seed <= shape.playoffTeamCount
      console.log(`  ${String(sd.seed).padStart(3)}  ${String(first.get(sd.seasonTeamId)).padEnd(10)} `
        + `${rec.padEnd(7)} ${e ? Number(e.points_for).toFixed(2).padStart(8) : ''}`
        + `${inField ? '' : '   (missed the field)'}`)
    }
    console.log(`\n  ⚠️  ESPN's wins/losses above are its CURRENT figures. If they have`)
    console.log(`  started counting playoff results, these will drift from the`)
    console.log(`  regular-season records the site shows, and the recap must use the`)
    console.log(`  regular-season ones. Say so rather than guessing which is which.`)
  }
}
void main()
