/**
 * Award computation.
 *
 * Pure and deterministic (§22.8): every award is derived from stored data and
 * regenerable, so a failed sync delays an award but never loses it. Nothing is
 * written HERE — generate.ts persists the result, once per week, after Monday
 * Night Football. See release.ts for why once.
 *
 * SCOPE: team scores, ESPN's pregame projections, per-player scoring lines and
 * the week's transactions. The two awards that still fall back to sample values
 * are The Mastermind and The Bench Bum: both need a slot-aware lineup
 * optimizer, which is a constrained assignment problem rather than a sort, and
 * both are wrong if solved greedily in a superflex league.
 *
 * Every award here is won by a MANAGER, not a matchup — including the ones that
 * describe a matchup outcome. "Lost by the largest margin" belongs to the team
 * that lost it.
 */
import { NON_STARTER_SLOTS, LINEUP_SLOT } from '@/lib/espn/constants'
import { optimalLineup, startingSeats, pointsLeftOnBench } from '@/lib/lineup/optimize'

const IR_SLOT = LINEUP_SLOT.IR

export interface AwardMatchup {
  matchupId: number
  week: number
  homeTeamId: number | null
  awayTeamId: number | null
  homeScore: number
  awayScore: number
  status: string
  /** ESPN's pregame projection. Null before ESPN publishes one. */
  homeProjected?: number | null
  awayProjected?: number | null
}

/**
 * One roster move, from `transactions`.
 *
 * ⚠️ ONE ROW PER DECISION. ESPN records a start/sit swap as a single row with
 * two items — the player in and the player out — so counting rows counts moves
 * and counting items counts them twice.
 */
export interface AwardTransaction {
  seasonTeamId: number
  /** WAIVER, FREE_AGENT, TRADE, DROP, IR_PLACE, IR_ACTIVATE, LINEUP. */
  kind: string
  /** ESPN ids of players this move ACQUIRED. Empty for a drop or a bench move. */
  acquiredPlayerIds: number[]
}

/**
 * The score of one matchup at one moment, from matchup_snapshots.
 *
 * Only Sweatin' It Out reads these. Everything else in the library works from
 * final numbers, which is why the capture cadence is declared per award.
 */
export interface AwardSnapshot {
  matchupId: number
  homeScore: number
  awayScore: number
  /** ISO instant. Lets an award say WHEN, not just how much. */
  capturedAt: string
}

/**
 * Which part of the NFL week an instant falls in, in US Eastern.
 *
 * ⚠️ DERIVED, NEVER ASSUMED. The obvious phrase for a comeback is "down going
 * into Monday night", and in week 1 that would have been false: Chenell's
 * 46.7-point deficit was at 6:14 PM on SUNDAY, and by Monday she was already
 * ahead by 21. A specific claim about when something happened has to come from
 * the timestamp.
 *
 * Returns null outside the windows it can name, so the caption drops the
 * phrase rather than guessing at one.
 */
export function slatePhase(at: Date): string | null {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hour12: false,
  }).formatToParts(at)
  const day = parts.find((p) => p.type === 'weekday')?.value ?? ''
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? -1) % 24

  if (day === 'Thu' && hour >= 20) return 'during Thursday night football'
  if (day === 'Sun') {
    if (hour < 13) return 'before Sunday kickoff'
    if (hour < 16) return 'during the Sunday early games'
    if (hour < 20) return 'during the Sunday afternoon games'
    return 'during Sunday night football'
  }
  if (day === 'Mon') {
    return hour < 20 ? 'heading into Monday night football' : 'during Monday night football'
  }
  // Monday night runs past midnight Eastern.
  if (day === 'Tue' && hour < 3) return 'in the last minutes of Monday night'
  return null
}

/** One player's line for the week, from player_week_scores. */
export interface AwardPlayer {
  seasonTeamId: number
  espnPlayerId: number
  name: string
  position: string
  nflTeam: string
  isStarter: boolean
  /** ESPN slot he actually occupied. 21 is IR, which cannot be started. */
  lineupSlotId: number
  /** Slots he could legally have occupied. The optimizer's constraint set. */
  eligibleSlots: number[]
  /**
   * Null when the player's game has not kicked off. NOT the same as zero, and
   * treating it as zero would hand The Prime Specimen to whoever happens to be
   * playing on Thursday.
   */
  actualPoints: number | null
  projectedPoints: number | null
}

/** Keys match catalog.ts, so no translation layer can drift. */
export type ComputedAwardKey =
  | 'cat_burglar'
  | 'dumpster_fire'
  | 'bad_beat'
  | 'public_execution'
  | 'prime_specimen'
  | 'nostradamus'
  | 'giant_killer'
  | 'choke_artist'
  | 'waiver_wire_wizard'
  | 'galaxy_brain'
  | 'mastermind'
  | 'bench_bum'
  | 'control_group'
  | 'photo_finish'
  | 'socialist'
  | 'one_man_army'
  | 'slay_girl_slay'
  | 'sweatin_it_out'
  | 'understudy'
  | 'free_fall'

export interface ComputedAward {
  key: ComputedAwardKey
  /** The manager who receives it. */
  teamId: number
  /** The other side of the matchup, where relevant. */
  opponentId: number | null
  /** What the card SHOWS. May carry a unit, e.g. "35%". */
  metricValue: string
  /**
   * What the card MEANS, for the numeric `awards.score` column that the season
   * leaderboard sorts on. Defaults to `Number(metricValue)`, which is right
   * for every award whose display value is a bare number — and NaN for the two
   * that render a percentage, which is how they first shipped with a null
   * score.
   */
  scoreValue?: number
  headline: string
  supporting: { label: string; value: string }[]
  /**
   * Colours the headline number when its DIRECTION carries meaning. The
   * Control Group is scored on distance from projection, so the winner is
   * decided by the absolute gap while the card still has to say which side of
   * it they landed on.
   */
  metricTone?: 'live' | 'loss'
  /**
   * Detail the CAPTION can use that does not belong on the card as a stat.
   * Merged into the commentary context alongside the supporting stats.
   */
  commentaryExtras?: Record<string, string>
  /** The player the award is evidence of, for player-driven awards. */
  player?: { espnPlayerId: number; name: string; position: string; nflTeam: string }
}

const f1 = (n: number) => n.toFixed(1)

interface Side {
  teamId: number
  opponentId: number | null
  score: number
  against: number
  matchupId: number
  projected: number | null
  projectedAgainst: number | null
}

/**
 * Teams that won their matchup this week, for awards that only make sense
 * against a result. Empty until the week is final, which correctly omits them.
 */
function winnerIds(all: AwardMatchup[], week: number): Set<number> {
  const out = new Set<number>()
  for (const m of all) {
    if (m.week !== week || m.status !== 'FINAL') continue
    // Outscoring nobody is not a win. See toSides.
    if (m.homeTeamId == null || m.awayTeamId == null) continue
    if (m.homeScore > m.awayScore) out.add(m.homeTeamId)
    if (m.awayScore > m.homeScore) out.add(m.awayTeamId)
  }
  return out
}

/**
 * One row per team, which is the shape every manager award reasons over.
 *
 * ⚠️ A BYE IS NOT A GAME AND PRODUCES NO SIDE. ESPN stores a rest week as a
 * matchup with one team and a null opponent, and the playoff weeks of a
 * twelve-team league with a six-team field contain two of them. Admitted here
 * the resting team arrives with a score of 0.00 against an opponent that does
 * not exist, and wins the Dumpster Fire — the award for the lowest score in the
 * league — for the crime of having finished in the top two.
 *
 * Nobody has to be excluded by name: a matchup missing a side is not a result.
 */
function toSides(matchups: AwardMatchup[]): Side[] {
  const out: Side[] = []
  for (const m of matchups) {
    if (m.homeTeamId == null || m.awayTeamId == null) continue
    if (m.homeTeamId != null) {
      out.push({
        teamId: m.homeTeamId, opponentId: m.awayTeamId,
        score: m.homeScore, against: m.awayScore, matchupId: m.matchupId,
        projected: m.homeProjected ?? null, projectedAgainst: m.awayProjected ?? null,
      })
    }
    if (m.awayTeamId != null) {
      out.push({
        teamId: m.awayTeamId, opponentId: m.homeTeamId,
        score: m.awayScore, against: m.homeScore, matchupId: m.matchupId,
        projected: m.awayProjected ?? null, projectedAgainst: m.homeProjected ?? null,
      })
    }
  }
  return out
}

/**
 * Compute every score-based award for a week.
 *
 * An award with no qualifying candidate is OMITTED rather than returned empty
 * (§22.2) — a week where nobody lost has no Bad Beat, and saying so is better
 * than showing a blank card.
 */
export function computeWeeklyAwards(
  all: AwardMatchup[],
  week: number,
  players: AwardPlayer[] = [],
  transactions: AwardTransaction[] = [],
  /** ESPN's lineup_slot_counts. Without it there is no lineup to optimize. */
  slotCounts: Record<string | number, number> = {},
  /** In-game captures, for the one award that needs the continuous record. */
  snapshots: AwardSnapshot[] = [],
  /**
   * Where each team sat before this week and where they sit now. Empty in
   * week 1, which has no table to move within.
   */
  rankChanges: { seasonTeamId: number; from: number; to: number }[] = [],
): ComputedAward[] {
  // Player awards land DURING the week — the best performance of a Sunday is
  // knowable on Sunday. Matchup awards need the week finished, because "lowest
  // winning score" is meaningless while games are still being played.
  const playerAwards = [
    ...computePlayerAwards(players),
    ...computeWaiverAward(players, transactions),
    ...computeRosterShapeAwards(players, winnerIds(all, week)),
  ]

  const matchups = all.filter((m) => m.week === week && m.status === 'FINAL')
  if (matchups.length === 0) return playerAwards

  const sides = toSides(matchups)
  const awards: ComputedAward[] = []

  // A win requires outscoring the opponent; a tie is neither a win nor a loss.
  const winners = sides.filter((s) => s.score > s.against)
  const losers = sides.filter((s) => s.score < s.against)

  // ---- The Cat Burglar: lowest score that still won ----
  const thief = [...winners].sort((a, b) => a.score - b.score)[0]
  if (thief) {
    awards.push({
      key: 'cat_burglar',
      teamId: thief.teamId,
      opponentId: thief.opponentId,
      metricValue: f1(thief.score),
      headline: `Won with ${f1(thief.score)} — the lowest winning score of the week.`,
      supporting: [{ label: 'Opponent', value: f1(thief.against) }],
    })
  }

  // ---- The Dumpster Fire: lowest team score in the league ----
  const worst = [...sides].sort((a, b) => a.score - b.score)[0]
  if (worst) {
    awards.push({
      key: 'dumpster_fire',
      teamId: worst.teamId,
      opponentId: worst.opponentId,
      metricValue: f1(worst.score),
      headline: `${f1(worst.score)} points. Nobody in the league did worse.`,
      supporting: [{ label: 'Final score', value: `${f1(worst.score)}\u2013${f1(worst.against)}` }],
    })
  }

  // ---- The Bad Beat: highest score that still lost ----
  const unlucky = [...losers].sort((a, b) => b.score - a.score)[0]
  if (unlucky) {
    awards.push({
      key: 'bad_beat',
      teamId: unlucky.teamId,
      opponentId: unlucky.opponentId,
      metricValue: f1(unlucky.score),
      headline: `Scored ${f1(unlucky.score)} and still lost by ${f1(unlucky.against - unlucky.score)}.`,
      supporting: [{ label: 'Margin', value: `-${f1(unlucky.against - unlucky.score)}` }],
    })
  }

  // ---- The Public Execution: lost by the largest margin ----
  const beaten = [...losers].sort((a, b) => (b.against - b.score) - (a.against - a.score))[0]
  if (beaten) {
    const margin = beaten.against - beaten.score
    awards.push({
      key: 'public_execution',
      teamId: beaten.teamId,
      opponentId: beaten.opponentId,
      metricValue: f1(margin),
      headline: `Beaten by ${f1(margin)}. This was not a contest.`,
      supporting: [{ label: 'Final score', value: `${f1(beaten.score)}\u2013${f1(beaten.against)}` }],
    })
  }

  // ---- The Giant Killer / The Choke Artist ----
  // Mirror images of one matchup: the projected underdog who won, and the
  // projected favorite who lost. Both need ESPN to have published a
  // projection, so both are skipped for a week where it never did.
  const upsets = winners
    .filter((w) => w.projected != null && w.projectedAgainst != null)
    .map((w) => ({ side: w, deficit: (w.projectedAgainst as number) - (w.projected as number) }))
    .filter((u) => u.deficit > 0)
    .sort((a, b) => b.deficit - a.deficit)

  const upset = upsets[0]
  if (upset) {
    awards.push({
      key: 'giant_killer',
      teamId: upset.side.teamId,
      opponentId: upset.side.opponentId,
      metricValue: f1(upset.deficit),
      headline: `Projected to lose by ${f1(upset.deficit)}. Won by ${f1(upset.side.score - upset.side.against)}.`,
      supporting: [
        { label: 'Projected', value: `${f1(upset.side.projected as number)}–${f1(upset.side.projectedAgainst as number)}` },
        { label: 'Final score', value: `${f1(upset.side.score)}\u2013${f1(upset.side.against)}` },
      ],
    })

    // The award belongs to the manager it happened TO, so the same matchup
    // hands the Choke Artist to the other side rather than to the winner.
    if (upset.side.opponentId != null) {
      awards.push({
        key: 'choke_artist',
        teamId: upset.side.opponentId,
        opponentId: upset.side.teamId,
        metricValue: f1(upset.deficit),
        headline: `Projected to win by ${f1(upset.deficit)}. Lost by ${f1(upset.side.score - upset.side.against)}.`,
        supporting: [
          { label: 'Projected', value: `${f1(upset.side.projectedAgainst as number)}–${f1(upset.side.projected as number)}` },
          { label: 'Final score', value: `${f1(upset.side.against)}\u2013${f1(upset.side.score)}` },
        ],
      })
    }
  }

  // ---- The Mastermind / The Bench Bum ----
  // Both are the same number read from opposite ends: the gap between what a
  // manager started and the best lineup their roster allowed. Only computed on a
  // final week, which is what makes it safe to read a missing stat line as a
  // zero rather than as "has not played" — see optimalLineup.
  const lineupGaps = computeLineupGaps(players, slotCounts)
  // Context for The Bench Bum. Jesse posted the highest score in the league
  // by forty points in week 1 and the card called it a mistake; the gap is
  // real, but "you left points behind" on the best week anyone had reads as a
  // scolding rather than a joke.
  const topScore = Math.max(...sides.map((x) => x.score), 0)

  if (lineupGaps.length > 0) {
    const tightest = lineupGaps[0]
    const loosest = lineupGaps[lineupGaps.length - 1]

    awards.push({
      key: 'mastermind',
      teamId: tightest.teamId,
      opponentId: null,
      metricValue: f1(tightest.gap),
      headline: tightest.gap === 0
        ? 'Started the best lineup their roster allowed. Nothing left behind.'
        : `Closest to an optimal lineup — only ${f1(tightest.gap)} more was available.`,
      // Best possible first: it is the yardstick, and the actual lineup reads
      // as a comparison against it rather than as a standalone score.
      supporting: [
        { label: 'Best possible', value: f1(tightest.best) },
        { label: 'Actual lineup', value: f1(tightest.started) },
      ],
    })

    // A week where everybody nailed it has no Bench Bum, and one manager
    // cannot hold both ends of the same measure.
    if (loosest.teamId !== tightest.teamId && loosest.gap > 0) {
      const bumSide = sides.find((x) => x.teamId === loosest.teamId)
      const ledTheLeague = bumSide != null && bumSide.score >= topScore
      const won = bumSide != null && bumSide.score > bumSide.against

      awards.push({
        key: 'bench_bum',
        teamId: loosest.teamId,
        opponentId: bumSide?.opponentId ?? null,
        metricValue: f1(loosest.gap),
        commentaryExtras: {
          verdict: ledTheLeague ? 'league-best' : won ? 'won' : 'lost',
        },
        headline: ledTheLeague
          ? `Top score in the league, and ${f1(loosest.gap)} more was still available.`
          : `The optimal lineup was worth ${f1(loosest.gap)} more.`,
        supporting: [
          { label: 'Best possible', value: f1(loosest.best) },
          { label: 'Actual lineup', value: f1(loosest.started) },
          ...(loosest.missed
            ? [{ label: 'Should have started', value: loosest.missed }]
            : []),
        ],
      })
    }
  }

  // ---- The Galaxy Brain: most roster moves, among managers who lost ----
  // "Roster moves" is every decision the manager made inside the scoring
  // period: waiver claims, free agent adds, drops, trades, IR moves and
  // start/sit swaps. ESPN scopes each transaction to a period itself, which is
  // the league's own Wednesday-waivers-to-Monday-night boundary — better than
  // any window we could define.
  const movesByTeam = new Map<number, Map<string, number>>()
  for (const t of transactions) {
    const kinds = movesByTeam.get(t.seasonTeamId) ?? new Map<string, number>()
    kinds.set(t.kind, (kinds.get(t.kind) ?? 0) + 1)
    movesByTeam.set(t.seasonTeamId, kinds)
  }
  const totalMoves = (teamId: number) =>
    [...(movesByTeam.get(teamId)?.values() ?? [])].reduce((n, c) => n + c, 0)

  const busiest = [...losers]
    .map((s) => ({ side: s, moves: totalMoves(s.teamId) }))
    .filter((x) => x.moves > 0)
    .sort((a, b) => b.moves - a.moves)[0]

  // A week where every loser stood pat has no Galaxy Brain, and saying so beats
  // handing it to someone who made a single move (§22.2).
  if (busiest && busiest.moves > 1) {
    const kinds = movesByTeam.get(busiest.side.teamId) ?? new Map()
    awards.push({
      key: 'galaxy_brain',
      teamId: busiest.side.teamId,
      opponentId: busiest.side.opponentId,
      metricValue: String(busiest.moves),
      headline: `${busiest.moves} roster moves. Still lost by ${f1(busiest.side.against - busiest.side.score)}.`,
      // ⚠️ ONE ROW, NOT ONE PER KIND. The card renders only the first two
      // supporting stats, so a four-line breakdown showed "3 free agents" and
      // "1 lineup change" against a headline of 6 and silently dropped the two
      // IR moves that made up the difference.
      supporting: [
        {
          label: 'Breakdown',
          value: MOVE_LABELS
            .filter(([kind]) => (kinds.get(kind) ?? 0) > 0)
            .map(([kind, , short]) => `${kinds.get(kind)} ${short}`)
            .join(' \u00b7 '),
        },
        { label: 'Final score', value: `${f1(busiest.side.score)}\u2013${f1(busiest.side.against)}` },
      ],
    })
  }

  // ---- The Photo Finish: narrowest win of the week ----
  const closest = [...winners].sort(
    (a, b) => (a.score - a.against) - (b.score - b.against),
  )[0]
  if (closest) {
    const margin = closest.score - closest.against
    awards.push({
      key: 'photo_finish',
      teamId: closest.teamId,
      opponentId: closest.opponentId,
      metricValue: f1(margin),
      headline: `Won by ${f1(margin)} — the closest game of the week.`,
      supporting: [{ label: 'Final score', value: `${f1(closest.score)}\u2013${f1(closest.against)}` }],
    })
  }

  // ---- Sweatin' It Out: biggest deficit erased ----
  // Defined as the largest deficit EVER faced rather than "behind going into
  // Monday night". No calendar arithmetic, it uses the whole record rather
  // than one arbitrary instant, and "came back from 40 down" is the better
  // story anyway.
  const byMatchup = new Map<number, AwardSnapshot[]>()
  for (const snap of snapshots) {
    const list = byMatchup.get(snap.matchupId) ?? []
    list.push(snap)
    byMatchup.set(snap.matchupId, list)
  }

  const comebacks = winners
    .map((side) => {
      const isHome = matchups.find((m) => m.matchupId === side.matchupId)?.homeTeamId === side.teamId
      let worst = 0
      let worstAt: string | null = null
      for (const snap of byMatchup.get(side.matchupId) ?? []) {
        const deficit = isHome
          ? snap.awayScore - snap.homeScore
          : snap.homeScore - snap.awayScore
        // FIRST time it got this bad, not the last. A frozen scoreboard holds
        // the same deficit for hours, and the moment it reached the low is the
        // honest answer to "when were they down that far".
        if (deficit > worst) { worst = deficit; worstAt = snap.capturedAt }
      }
      return { side, deficit: worst, worstAt }
    })
    .filter((c) => c.deficit > 0)
    .sort((a, b) => b.deficit - a.deficit)

  const comeback = comebacks[0]
  if (comeback) {
    const when = comeback.worstAt ? slatePhase(new Date(comeback.worstAt)) : null
    awards.push({
      key: 'sweatin_it_out',
      teamId: comeback.side.teamId,
      opponentId: comeback.side.opponentId,
      metricValue: f1(comeback.deficit),
      headline: `Trailed by ${f1(comeback.deficit)}${when ? ` ${when}` : ''}. Won by ${f1(comeback.side.score - comeback.side.against)}.`,
      // The deficit is already the headline number; repeating it as a stat
      // wasted the only other slot the card renders.
      supporting: [
        { label: 'Final score', value: `${f1(comeback.side.score)}–${f1(comeback.side.against)}` },
      ],
      ...(when ? { commentaryExtras: { when } } : {}),
    })
  }

  // ---- Free Fallin': biggest drop down the table ----
  // The rank already encodes record first and points second, in the league's
  // own seeding order, so nothing extra needs weighting here.
  //
  // ⚠️ THE METRIC IS PLACES, NOT POINTS. In a twelve-team league the most
  // anyone can fall is eleven, so any figure with a decimal or above eleven
  // means the card is showing a placeholder rather than a result.
  const fallen = [...rankChanges]
    .map((r) => ({ ...r, dropped: r.to - r.from }))
    .filter((x) => x.dropped > 0)
    .sort((a, b) => b.dropped - a.dropped || a.seasonTeamId - b.seasonTeamId)[0]

  if (fallen) {
    awards.push({
      key: 'free_fall',
      teamId: fallen.seasonTeamId,
      opponentId: sides.find((s) => s.teamId === fallen.seasonTeamId)?.opponentId ?? null,
      metricValue: `\u2212${fallen.dropped}`,
      scoreValue: fallen.dropped,
      metricTone: 'loss',
      headline: `Down ${fallen.dropped} ${fallen.dropped === 1 ? 'place' : 'places'}, from ${fallen.from} to ${fallen.to}.`,
      supporting: [
        { label: 'Starting rank', value: String(fallen.from) },
        { label: 'Ending rank', value: String(fallen.to) },
      ],
    })
  }

  return [...awards, ...playerAwards]
}

/**
 * Awards about the SHAPE of a roster's scoring rather than its size.
 *
 * ⚠️ SHARE OF TEAM TOTAL IS NOT A SHAPE MEASURE. Both of these originally read
 * the top scorer's percentage of his team, and it failed twice over against
 * real week 1 data:
 *
 *   * It correlated -0.64 with the team's total. That is arithmetic, not luck
 *     — score badly and whoever did score owns a bigger fraction — so The One
 *     Man Army went to the WORST team in the league, piling a third award onto
 *     the manager who already had The Dumpster Fire and The Public Execution.
 *   * Its range was 20% to 35%, with five of twelve teams tied at 20-21%. The
 *     Socialist was a coin flip between five managers.
 *
 * So The Socialist now reads a team's WEAKEST starter, which correlates +0.33
 * and spreads from -1.0 to 5.1, and The One Man Army is restricted to teams
 * that actually won — carrying a loss is The Bad Beat's story, not this one.
 */
function computeRosterShapeAwards(
  players: AwardPlayer[],
  winners: Set<number>,
): ComputedAward[] {
  const awards: ComputedAward[] = []
  const evidence = (p: AwardPlayer) => ({
    espnPlayerId: p.espnPlayerId, name: p.name, position: p.position, nflTeam: p.nflTeam,
  })

  const byTeam = new Map<number, AwardPlayer[]>()
  for (const p of players) {
    const roster = byTeam.get(p.seasonTeamId) ?? []
    roster.push(p)
    byTeam.set(p.seasonTeamId, roster)
  }

  interface Shape {
    teamId: number
    top: AwardPlayer
    /** The lowest-scoring starter. */
    floor: AwardPlayer
    /** Best starter minus worst. The Socialist's measure. */
    spread: number
    share: number
    total: number
    over: number
    overBy: number
    /** Signed: positive means the team beat its projection. */
    projectionGap: number
    offProjection: number
  }

  const shapes: Shape[] = []
  for (const [teamId, roster] of byTeam) {
    const starters = roster.filter((p) => p.isStarter && p.actualPoints != null)
    // A team whose starters scored nothing has no shape to speak of, and a
    // share of zero points is a division by zero waiting to happen.
    const total = starters.reduce((n, p) => n + (p.actualPoints as number), 0)
    if (starters.length === 0 || total <= 0) continue

    const ranked = [...starters].sort(
      (a, b) => (b.actualPoints as number) - (a.actualPoints as number),
    )
    const top = ranked[0]
    const floor = ranked[ranked.length - 1]

    const projected = starters.filter((p) => p.projectedPoints != null)
    const beat = projected.filter((p) => (p.actualPoints as number) > (p.projectedPoints as number))

    shapes.push({
      teamId,
      top,
      floor,
      spread: (top.actualPoints as number) - (floor.actualPoints as number),
      share: (top.actualPoints as number) / total,
      total,
      over: beat.length,
      overBy: beat.reduce((n, p) => n + ((p.actualPoints as number) - (p.projectedPoints as number)), 0),
      projectionGap: total - projected.reduce((n, p) => n + (p.projectedPoints as number), 0),
      offProjection: Math.abs(
        total - projected.reduce((n, p) => n + (p.projectedPoints as number), 0),
      ),
    })
  }
  if (shapes.length === 0) return awards

  const pct = (n: number) => `${Math.round(n * 100)}%`

  // ---- The One Man Army: one player carried them to a WIN ----
  // Winners only. Unrestricted, this lands on the lowest-scoring team in the
  // league every time, and "he was 35% of an 81-point disaster" is not the
  // story the award is telling.
  const carried = [...shapes]
    .filter((x) => winners.has(x.teamId))
    .sort((a, b) => b.share - a.share || a.teamId - b.teamId)[0]

  if (carried) {
    awards.push({
      key: 'one_man_army',
      teamId: carried.teamId,
      opponentId: null,
      metricValue: pct(carried.share),
      scoreValue: carried.share,
      headline: `${carried.top.name} was ${pct(carried.share)} of the score that won it.`,
      // "Next best" was a lie: this figure is every OTHER starter added
      // together, which read as one implausible 81-point team-mate.
      supporting: [
        { label: 'Player points', value: f1(carried.top.actualPoints as number) },
        { label: 'Everyone else', value: f1(carried.total - (carried.top.actualPoints as number)) },
      ],
      player: evidence(carried.top),
    })
  }

  // ---- The Socialist: the tightest spread between best and worst starter ----
  //
  // ⚠️ THIS IS ABOUT DISTRIBUTION, NOT QUALITY, and the copy has to say so.
  // Two earlier versions both claimed something they could not measure:
  //
  //   share of team total — five of twelve teams landed inside one percentage
  //     point of each other, so the winner was a coin flip
  //   the highest FLOOR — crowned a lineup whose weakest starter was Matthew
  //     Stafford on 5.1 against a 22.2 projection, under the words "not one
  //     bad start in the whole lineup". A floor cannot tell a good five-point
  //     game from a catastrophic one.
  //
  // The margin from best starter to worst says only what it measures: everyone
  // did roughly the same amount of work. Whether that amount was any good is
  // The Dumpster Fire's business.
  const shared = [...shapes]
    .sort((a, b) => a.spread - b.spread || a.teamId - b.teamId)[0]

  if (shared && shared.teamId !== carried?.teamId) {
    awards.push({
      key: 'socialist',
      teamId: shared.teamId,
      opponentId: null,
      metricValue: f1(shared.spread),
      headline: `Just ${f1(shared.spread)} between their best starter and their worst.`,
      supporting: [
        { label: 'Strongest starter', value: `${shared.top.name} · ${f1(shared.top.actualPoints as number)}` },
        { label: 'Weakest starter', value: `${shared.floor.name} · ${f1(shared.floor.actualPoints as number)}` },
      ],
    })
  }

  // ---- The Control Group: closest to its own projection ----
  // Won on the ABSOLUTE distance from projection — landing either side of it
  // is equally uncanny — but displayed signed, because "4.3 off" leaves the
  // reader unable to tell whether they beat it or missed it.
  const calm = [...shapes].sort((a, b) => a.offProjection - b.offProjection || a.teamId - b.teamId)[0]
  const over = calm.projectionGap >= 0
  awards.push({
    key: 'control_group',
    teamId: calm.teamId,
    opponentId: null,
    metricValue: `${over ? '+' : '\u2212'}${f1(Math.abs(calm.projectionGap))}`,
    scoreValue: calm.offProjection,
    metricTone: over ? 'live' : 'loss',
    headline: `Finished ${f1(calm.offProjection)} from their projection. Nothing to see here.`,
    supporting: [
      { label: 'Projected', value: f1(calm.total - calm.projectionGap) },
      { label: 'Scored', value: f1(calm.total) },
    ],
  })

  // ---- Slay Girl Slay: most starters over their projection ----
  const slayed = [...shapes].sort((a, b) => b.over - a.over || b.overBy - a.overBy)[0]
  // A week where nobody's lineup beat expectations has no winner, and handing
  // it to whoever managed one overperformer is not the same award (§22.2).
  if (slayed.over > 1) {
    awards.push({
      key: 'slay_girl_slay',
      teamId: slayed.teamId,
      opponentId: null,
      metricValue: String(slayed.over),
      headline: `${slayed.over} starters beat their projection.`,
      supporting: [{ label: 'Combined points over', value: f1(slayed.overBy) }],
    })
  }

  // ---- The Understudy: best week from a bench ----
  // IR is excluded: he could not legally have been started, so leaving him
  // there was not a decision.
  const benched = players
    .filter((p) => !p.isStarter && p.lineupSlotId !== IR_SLOT && p.actualPoints != null)
    .sort((a, b) => (b.actualPoints as number) - (a.actualPoints as number))[0]

  if (benched && (benched.actualPoints as number) > 0) {
    awards.push({
      key: 'understudy',
      teamId: benched.seasonTeamId,
      opponentId: null,
      metricValue: f1(benched.actualPoints as number),
      headline: `${benched.name} scored ${f1(benched.actualPoints as number)} without leaving the bench.`,
      supporting: [
        { label: 'Position', value: `${benched.position} · ${benched.nflTeam}` },
        ...(benched.projectedPoints != null
          ? [{ label: 'Projected', value: f1(benched.projectedPoints) }]
          : []),
      ],
      player: evidence(benched),
    })
  }

  return awards
}

interface LineupGap {
  teamId: number
  /** What the manager's starters actually scored. */
  started: number
  /** What the best legal lineup would have scored. */
  best: number
  gap: number
  /** The benched player who should have started, for the card. */
  missed: string | null
}

/**
 * Every manager's gap between the lineup started and the best one available,
 * ascending — tightest first.
 *
 * ⚠️ IR PLAYERS ARE NOT CANDIDATES. A player on injured reserve cannot be
 * started, whatever his eligible slots say, so including him would invent a
 * lineup nobody was allowed to field and hand The Bench Bum to whoever had the
 * unluckiest injury.
 *
 * ⚠️ A MISSING STAT LINE IS ZERO HERE. Everywhere else in this engine it means
 * "has not kicked off"; this runs only on a final week, where it means he did
 * not score. Treating it as unknown would quietly drop eligible players out of
 * the optimal lineup and understate every gap.
 */
function computeLineupGaps(
  players: AwardPlayer[],
  slotCounts: Record<string | number, number>,
): LineupGap[] {
  const seats = startingSeats(slotCounts, NON_STARTER_SLOTS)
  if (seats.length === 0 || players.length === 0) return []

  const byTeam = new Map<number, AwardPlayer[]>()
  for (const p of players) {
    const roster = byTeam.get(p.seasonTeamId) ?? []
    roster.push(p)
    byTeam.set(p.seasonTeamId, roster)
  }

  const gaps: LineupGap[] = []
  for (const [teamId, roster] of byTeam) {
    // Without eligibility there is no constraint set, and an "optimal" lineup
    // computed from nothing would be a fabricated number on a real card.
    if (roster.every((p) => p.eligibleSlots.length === 0)) continue

    const candidates = roster
      .filter((p) => p.lineupSlotId !== IR_SLOT && p.eligibleSlots.length > 0)
      .map((p) => ({
        espnPlayerId: p.espnPlayerId,
        name: p.name,
        points: p.actualPoints ?? 0,
        eligibleSlots: p.eligibleSlots,
      }))

    const started = roster
      .filter((p) => p.isStarter)
      .reduce((n, p) => n + (p.actualPoints ?? 0), 0)

    const optimal = optimalLineup(candidates, seats)
    const gap = pointsLeftOnBench(optimal.total, started)

    // The single biggest miss: the highest scorer the optimizer would have
    // started who was actually on the bench.
    const startedIds = new Set(roster.filter((p) => p.isStarter).map((p) => p.espnPlayerId))
    const missed = optimal.assignments
      .map((a) => a.player)
      .filter((p) => !startedIds.has(p.espnPlayerId))
      .sort((a, b) => b.points - a.points)[0]

    gaps.push({
      teamId,
      started,
      best: optimal.total,
      gap,
      missed: missed ? `${missed.name} (${f1(missed.points)})` : null,
    })
  }

  // Ties break on team id so the same week always names the same manager.
  return gaps.sort((a, b) => a.gap - b.gap || a.teamId - b.teamId)
}

/**
 * Display order for the Galaxy Brain breakdown: kind, long label, and the
 * short form used in the single-row summary the card has space for.
 */
const MOVE_LABELS: [string, string, string][] = [
  ['WAIVER', 'Waiver claims', 'waiver'],
  ['FREE_AGENT', 'Free agents', 'FA'],
  ['TRADE', 'Trades', 'trade'],
  ['DROP', 'Drops', 'drop'],
  ['LINEUP', 'Lineup changes', 'lineup'],
  ['IR_PLACE', 'To IR', 'to IR'],
  ['IR_ACTIVATE', 'From IR', 'from IR'],
]

/**
 * The Waiver Wire Wizard: the highest-scoring player acquired this week.
 *
 * Credited to the manager who claimed him, per the catalog formula — which
 * deliberately does NOT require that the pickup was started. "Grabbed the
 * highest scoring free agent" is the claim being made, and a manager who
 * correctly identified him has done the hard part even if he sat. Whether he
 * started is shown on the card instead of silently deciding it.
 *
 * Trades are excluded: acquiring a player by trade is a different skill, and
 * The Cat Burglar is not this award.
 */
function computeWaiverAward(
  players: AwardPlayer[],
  transactions: AwardTransaction[],
): ComputedAward[] {
  const pickups = new Map<number, number>()
  for (const t of transactions) {
    if (t.kind !== 'WAIVER' && t.kind !== 'FREE_AGENT') continue
    for (const id of t.acquiredPlayerIds) pickups.set(id, t.seasonTeamId)
  }
  if (pickups.size === 0) return []

  const scored = players
    .filter((p) => pickups.has(p.espnPlayerId) && p.actualPoints != null)
    // The team that CLAIMED him, which is not always the team he ended the
    // week on — a pickup can be dropped again days later.
    .map((p) => ({ p, teamId: pickups.get(p.espnPlayerId) as number }))
    .sort((a, b) => (b.p.actualPoints as number) - (a.p.actualPoints as number))

  const best = scored[0]
  if (!best) return []

  return [{
    key: 'waiver_wire_wizard',
    teamId: best.teamId,
    opponentId: null,
    metricValue: f1(best.p.actualPoints as number),
    headline: `${best.p.name} scored ${f1(best.p.actualPoints as number)} after being picked up this week.`,
    supporting: [
      { label: 'Position', value: `${best.p.position} · ${best.p.nflTeam}` },
      { label: 'Lineup', value: best.p.isStarter ? 'Started' : 'Benched' },
      ...(best.p.projectedPoints != null
        ? [{ label: 'Projected', value: f1(best.p.projectedPoints) }]
        : []),
    ],
    player: {
      espnPlayerId: best.p.espnPlayerId, name: best.p.name,
      position: best.p.position, nflTeam: best.p.nflTeam,
    },
  }]
}

/**
 * Awards decided by a single player's line rather than by a matchup result.
 *
 * Only STARTED players count. A 30-point week from someone's bench is a Bench
 * Bum story, not a Prime Specimen one — the award is for the manager's
 * decision, and leaving him on the bench was the opposite decision.
 *
 * A player whose game has not kicked off has `actualPoints: null` and is
 * skipped. Reading that as zero would be harmless here but wrong in
 * Nostradamus, where it would score as the largest miss of the week.
 */
function computePlayerAwards(players: AwardPlayer[]): ComputedAward[] {
  const awards: ComputedAward[] = []
  const started = players.filter((p) => p.isStarter && p.actualPoints != null)
  if (started.length === 0) return awards

  const evidence = (p: AwardPlayer) => ({
    espnPlayerId: p.espnPlayerId, name: p.name, position: p.position, nflTeam: p.nflTeam,
  })

  // ---- The Prime Specimen: highest-scoring started player ----
  const best = [...started].sort((a, b) => (b.actualPoints as number) - (a.actualPoints as number))[0]
  if (best) {
    awards.push({
      key: 'prime_specimen',
      teamId: best.seasonTeamId,
      opponentId: null,
      metricValue: f1(best.actualPoints as number),
      headline: `${best.name} put up ${f1(best.actualPoints as number)} — the best in the league.`,
      supporting: [
        { label: 'Position', value: `${best.position} · ${best.nflTeam}` },
        ...(best.projectedPoints != null
          ? [{ label: 'Projected', value: f1(best.projectedPoints) }]
          : []),
      ],
      player: evidence(best),
    })
  }

  // ---- Fantasy Nostradamus: largest actual-minus-projected among starters ----
  const beats = started
    .filter((p) => p.projectedPoints != null)
    .map((p) => ({ p, over: (p.actualPoints as number) - (p.projectedPoints as number) }))
    .sort((a, b) => b.over - a.over)

  // A week where every starter missed his projection has no Nostradamus. Saying
  // so beats handing it to whoever missed by least (§22.2).
  const seer = beats[0]
  if (seer && seer.over > 0) {
    awards.push({
      key: 'nostradamus',
      teamId: seer.p.seasonTeamId,
      opponentId: null,
      metricValue: f1(seer.over),
      headline: `${seer.p.name} cleared his projection by ${f1(seer.over)}.`,
      // Projection first: it is the number the result is being measured
      // against, and only the first two supporting stats fit on a card.
      supporting: [
        { label: 'Projected', value: f1(seer.p.projectedPoints as number) },
        { label: 'Actual', value: f1(seer.p.actualPoints as number) },
      ],
      player: evidence(seer.p),
    })
  }

  return awards
}

/** Season tallies — who collects which award most often (§22.7). */
export function computeAwardLeaderboard(
  all: AwardMatchup[], throughWeek: number,
): Map<ComputedAwardKey, { teamId: number; count: number }[]> {
  const tally = new Map<ComputedAwardKey, Map<number, number>>()
  for (let w = 1; w <= throughWeek; w++) {
    for (const award of computeWeeklyAwards(all, w)) {
      if (!tally.has(award.key)) tally.set(award.key, new Map())
      const inner = tally.get(award.key)!
      inner.set(award.teamId, (inner.get(award.teamId) ?? 0) + 1)
    }
  }

  const out = new Map<ComputedAwardKey, { teamId: number; count: number }[]>()
  for (const [key, inner] of tally) {
    out.set(key, [...inner.entries()]
      .map(([teamId, count]) => ({ teamId, count }))
      .sort((a, b) => b.count - a.count))
  }
  return out
}


/* ============================================================
   Position Kings
   ============================================================ */

/**
 * Best started player at each position.
 *
 * Not an award in the catalog sense — it renders as a strip across the top of
 * the page rather than as seven more cards, and it is stored under its own
 * keys.
 *
 * It is here because it is the ONLY thing in the library that spreads
 * mechanically. Every award ranks managers against each other on one number,
 * so the same few collect them all; this partitions the player pool instead,
 * and one player cannot be the best quarterback AND the best tight end. The
 * kicker and the defense are the most valuable rows precisely because neither
 * has anything to do with whether a team is good.
 */
export const KING_POSITIONS = ['QB', 'RB', 'WR', 'TE', 'K', 'D/ST'] as const
export type KingPosition = (typeof KING_POSITIONS)[number]

export interface PositionKing {
  position: KingPosition
  seasonTeamId: number
  espnPlayerId: number
  name: string
  nflTeam: string
  points: number
  projectedPoints: number | null
}

export function computePositionKings(players: AwardPlayer[]): PositionKing[] {
  const kings: PositionKing[] = []

  for (const position of KING_POSITIONS) {
    const best = players
      .filter((p) => p.isStarter && p.position === position && p.actualPoints != null)
      // Ties break on player id so the same week always crowns the same player.
      .sort((a, b) =>
        (b.actualPoints as number) - (a.actualPoints as number) ||
        a.espnPlayerId - b.espnPlayerId)[0]

    // A position nobody started has no king. Showing the best BENCHED player
    // there would quietly change what the row means.
    if (!best) continue

    kings.push({
      position,
      seasonTeamId: best.seasonTeamId,
      espnPlayerId: best.espnPlayerId,
      name: best.name,
      nflTeam: best.nflTeam,
      points: best.actualPoints as number,
      projectedPoints: best.projectedPoints,
    })
  }

  return kings
}
