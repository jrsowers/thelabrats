/**
 * The playoff picture, as a set of facts rather than a set of opinions.
 *
 * The weekly recap carries a Playoff Forecast section from week 11 of 2026
 * onward, and that section is the single easiest place in this project to
 * start making things up. "Colin is basically safe" and "Keshia needs help"
 * are the kind of sentences that sound analytical and are actually vibes.
 *
 * So the writer gets numbers and buckets from here, and writes prose about
 * them. Per CLAUDE.md the LLM computes nothing: every figure below is derived
 * or comes from ESPN, and the recap is not permitted to invent a seventh.
 *
 * ## What is ours and what is ESPN's
 *
 * `status` and `magicNumber` are ours, computed conservatively — they answer
 * "what is mathematically settled", never "what is likely". `espnOdds` is
 * ESPN's own Monte Carlo and is the only probabilistic number in the file.
 * Keeping those separate matters: a team can be 4% to make it and still not
 * be eliminated, and a recap that blurs the two is lying in both directions.
 *
 * Nothing here is hardcoded to twelve teams or six spots — both come from
 * season configuration, as does the length of the regular season.
 */
import type { StandingsRow } from './compute'
import { computePlayoffStatus, type PlayoffStatus } from './compute'

export interface PlayoffTeam {
  seasonTeamId: number
  seed: number
  wins: number
  losses: number
  ties: number
  pointsFor: number
  /** CLINCHED and ELIMINATED are mathematical. IN and BUBBLE are positional. */
  status: PlayoffStatus
  /** ESPN's Monte Carlo, 0–1. Null when ESPN has published no simulation. */
  espnOdds: number | null
  /**
   * Wins behind the team holding the last playoff place, counting a tie as
   * half. Zero for that team itself; negative for everybody above the line.
   */
  gamesBackOfCut: number
  /**
   * Additional wins that would mathematically guarantee a place, assuming
   * every other result goes against them. 0 means already clinched.
   *
   * ⚠️ NULL IS NOT THE SAME AS ELIMINATED. It means no number of wins
   * guarantees anything — which covers a dead team AND a live team whose
   * fate is partly in other people's hands. Those read very differently in
   * prose ("Doug is out" versus "Keshia needs help"), so pair this with
   * `status` and `controlsOwnFate` rather than reading it alone. Two of the
   * first tests written against this file got that wrong.
   */
  magicNumber: number | null
  /**
   * True when winning out would settle it without anybody's cooperation.
   * This is the "controls their own destiny" line, computed rather than felt.
   */
  controlsOwnFate: boolean
}

export interface PlayoffPicture {
  throughWeek: number
  weeksRemaining: number
  playoffSpots: number
  /** Seed order, best first. */
  teams: PlayoffTeam[]
  /** Holding the final place, and the first team missing out. */
  lastIn: PlayoffTeam | null
  firstOut: PlayoffTeam | null
  clinched: PlayoffTeam[]
  eliminated: PlayoffTeam[]
  /** Still mathematically alive, currently outside the places. */
  bubble: PlayoffTeam[]
}

/** Wins, counting a tie as half of one. */
const winPoints = (r: { wins: number; ties: number }) => r.wins + r.ties * 0.5

/**
 * The fewest extra wins that settle it, using the same conservative test as
 * `computePlayoffStatus`: this team wins `w` more and loses the rest, every
 * rival wins out, and we ask whether enough rivals could still reach them.
 *
 * It deliberately ignores tiebreakers. Head-to-head and points-for can only
 * ever help a team that is level, so a magic number computed without them is
 * never too small — and a forecast that overstates what is settled is the one
 * failure mode worth engineering against.
 */
function magicNumberFor(
  row: StandingsRow,
  rows: StandingsRow[],
  remaining: number,
  playoffSpots: number,
): number | null {
  for (let w = 0; w <= remaining; w++) {
    const floor = winPoints(row) + w
    const couldCatch = rows.filter(
      (o) => o.seasonTeamId !== row.seasonTeamId
        && winPoints(o) + remaining >= floor,
    ).length
    if (couldCatch < playoffSpots) return w
  }
  return null
}

export function buildPlayoffPicture(
  rows: StandingsRow[],
  opts: {
    throughWeek: number
    regularSeasonWeeks: number
    playoffSpots: number
    /** seasonTeamId → ESPN's 0–1 probability. */
    espnOdds?: Map<number, number | null>
  },
): PlayoffPicture {
  const { throughWeek, regularSeasonWeeks, playoffSpots } = opts
  const weeksRemaining = Math.max(0, regularSeasonWeeks - throughWeek)
  const status = computePlayoffStatus(rows, regularSeasonWeeks, throughWeek, playoffSpots)

  const bySeed = [...rows].sort((a, b) => a.rank - b.rank)
  const cut = bySeed[playoffSpots - 1] ?? null
  const cutPoints = cut ? winPoints(cut) : 0

  const magic = new Map<number, number | null>(
    rows.map((r) => [
      r.seasonTeamId,
      status.get(r.seasonTeamId) === 'ELIMINATED'
        ? null
        : magicNumberFor(r, rows, weeksRemaining, playoffSpots),
    ]),
  )

  const teams: PlayoffTeam[] = bySeed.map((r) => ({
    seasonTeamId: r.seasonTeamId,
    seed: r.rank,
    wins: r.wins,
    losses: r.losses,
    ties: r.ties,
    pointsFor: r.pointsFor,
    status: status.get(r.seasonTeamId) ?? 'BUBBLE',
    espnOdds: opts.espnOdds?.get(r.seasonTeamId) ?? null,
    gamesBackOfCut: cut ? cutPoints - winPoints(r) : 0,
    magicNumber: magic.get(r.seasonTeamId) ?? null,
    controlsOwnFate: magic.get(r.seasonTeamId) != null,
  }))

  return {
    throughWeek,
    weeksRemaining,
    playoffSpots,
    teams,
    lastIn: teams[playoffSpots - 1] ?? null,
    firstOut: teams[playoffSpots] ?? null,
    clinched: teams.filter((t) => t.status === 'CLINCHED'),
    eliminated: teams.filter((t) => t.status === 'ELIMINATED'),
    bubble: teams.filter((t) => t.status === 'BUBBLE'),
  }
}
