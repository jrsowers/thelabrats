/**
 * All-play records and expected wins — the schedule-luck engine.
 *
 * A fantasy win is two facts welded together: you scored well, and the one
 * opponent the schedule handed you did not. The standings table can only show
 * you the weld. All-play separates them by asking a different question of every
 * week: not "did you beat your opponent", but "how many of the other eleven
 * teams would you have beaten with that score".
 *
 * From that, one number falls out — expected wins — and from expected wins,
 * luck. A team 2.8 wins above its expectation did not play better than its
 * record; it played a kinder calendar. A team 2.5 below it is the one the
 * league is about to tell you "just wasn't clutch".
 *
 * Pure, no I/O, deterministic. Nothing here is a probability, a projection or
 * a simulation: it is a complete count over games that have already been
 * played, which is the only reason it is allowed anywhere near published copy.
 */

export interface AllPlayGame {
  week: number
  homeTeamId: number | null
  awayTeamId: number | null
  homeScore: number
  awayScore: number
  status: string
}

export interface AllPlayRecord {
  seasonTeamId: number
  /** Scores this team beat, across every week it played. */
  wins: number
  /** Scores that beat it. */
  losses: number
  /** Exact ties. Rare, and counted as half a win throughout. */
  ties: number
  /** Weeks this team actually took the field. A bye is not a week played. */
  weeksPlayed: number
  /**
   * Wins the team's scoring earned it, to two decimals.
   *
   * Summed PER WEEK as its share of that week's field, not derived from the
   * season all-play percentage. See `expectedWinsFor` for why those differ.
   */
  expectedWins: number
  /** Real wins, ties counted as half. The thing the table shows. */
  actualWins: number
  /**
   * actualWins − expectedWins. Positive means the schedule was kind.
   *
   * This is NOT a judgment about the manager. It is the residue left after
   * scoring is accounted for, and the whole point is that nobody controls it.
   */
  luck: number
}

/** A score that counts: a real, finished game with two real teams in it. */
function playedSides(game: AllPlayGame): { teamId: number; score: number }[] {
  if (game.status !== 'FINAL') return []
  // ⚠️ A BYE IS A ROW WITH A NULL OPPONENT, NOT A 0-0 GAME (CLAUDE.md).
  // Read as a game it drops a zero into the week's field, which would hand
  // every other team in the league a free all-play win and charge the resting
  // team eleven losses for a week it was not asked to play. Both halves of that
  // are wrong, and the second one is wrong about the best teams in the league,
  // since byes go to the top seeds.
  if (game.homeTeamId == null || game.awayTeamId == null) return []
  return [
    { teamId: game.homeTeamId, score: game.homeScore },
    { teamId: game.awayTeamId, score: game.awayScore },
  ]
}

/**
 * Every team's score for one week, in no particular order.
 *
 * Exported because "what did the field look like that week" is a question the
 * writing layer asks constantly and must never answer by eye.
 */
export function weekField(
  games: AllPlayGame[],
  week: number,
): { teamId: number; score: number }[] {
  return games
    .filter((g) => g.week === week)
    .flatMap(playedSides)
}

/**
 * One team's expected wins for one week: the fraction of the field it beat.
 *
 * ⚠️ THE DIVISOR IS THAT WEEK'S FIELD, NOT TWELVE. Weeks do not all have the
 * same number of teams in them — a playoff week has byes, an early week can
 * have a postponed game — and hardcoding the league size silently deflates
 * every team's expectation in any week that was short. Count what was there.
 *
 * A team alone in its week has no field to be measured against and gets 0.5:
 * a coin flip is the only honest answer, and it is also exactly what the
 * season-long sum needs so the league's expected wins still add up to the
 * league's actual wins.
 */
export function expectedWinsFor(
  field: { teamId: number; score: number }[],
  teamId: number,
): number {
  const mine = field.find((f) => f.teamId === teamId)
  if (!mine) return 0
  const others = field.filter((f) => f.teamId !== teamId)
  if (others.length === 0) return 0.5

  let beaten = 0
  let tied = 0
  for (const other of others) {
    if (mine.score > other.score) beaten++
    else if (mine.score === other.score) tied++
  }
  return (beaten + tied * 0.5) / others.length
}

/**
 * All-play records for every team over the games supplied.
 *
 * ⚠️ PASS REGULAR-SEASON GAMES ONLY. Luck is a claim about the schedule that
 * decided the standings, and the postseason has no standings — a semifinalist
 * resting on a bye and a consolation team playing out the string are not part
 * of the same field. `regularSeasonOnly` in `src/lib/season/calendar.ts` is the
 * filter; this function will faithfully compute nonsense if you skip it.
 *
 * Teams are discovered from the games, so a team that never played does not
 * appear — better than a row of zeros that reads like a 0-143 season.
 */
export function allPlayRecords(games: AllPlayGame[]): AllPlayRecord[] {
  const weeks = [...new Set(games.flatMap((g) => (playedSides(g).length ? [g.week] : [])))]
    .sort((a, b) => a - b)

  const acc = new Map<number, AllPlayRecord>()
  const ensure = (teamId: number): AllPlayRecord => {
    const existing = acc.get(teamId)
    if (existing) return existing
    const fresh: AllPlayRecord = {
      seasonTeamId: teamId,
      wins: 0, losses: 0, ties: 0,
      weeksPlayed: 0,
      expectedWins: 0, actualWins: 0, luck: 0,
    }
    acc.set(teamId, fresh)
    return fresh
  }

  for (const week of weeks) {
    const field = weekField(games, week)
    for (const entry of field) {
      const row = ensure(entry.teamId)
      row.weeksPlayed++
      row.expectedWins += expectedWinsFor(field, entry.teamId)
      for (const other of field) {
        if (other.teamId === entry.teamId) continue
        if (entry.score > other.score) row.wins++
        else if (entry.score < other.score) row.losses++
        else row.ties++
      }
    }
  }

  // Real results, from the same games, so the two halves of `luck` can never
  // be measured over different sets of weeks.
  for (const game of games) {
    const sides = playedSides(game)
    if (sides.length !== 2) continue
    const [home, away] = sides
    if (home.score === away.score) {
      ensure(home.teamId).actualWins += 0.5
      ensure(away.teamId).actualWins += 0.5
    } else if (home.score > away.score) {
      ensure(home.teamId).actualWins += 1
    } else {
      ensure(away.teamId).actualWins += 1
    }
  }

  for (const row of acc.values()) {
    row.expectedWins = round2(row.expectedWins)
    row.luck = round2(row.actualWins - row.expectedWins)
  }

  return [...acc.values()].sort((a, b) => b.luck - a.luck || a.seasonTeamId - b.seasonTeamId)
}

/**
 * Rounded to two places so the same figure printed twice is the same figure.
 * Floating-point sums of elevenths do not land on clean decimals, and a table
 * that shows 2.82 next to prose that says 2.8200000000000003 looks broken.
 */
const round2 = (n: number): number => Math.round(n * 100) / 100

/**
 * The teams whose record most overstates and most understates their scoring.
 *
 * Returned as a pair because they are only interesting together: one lucky
 * team is an anecdote, the gap between the luckiest and the unluckiest is the
 * shape of a season. Null when fewer than two teams played.
 */
export function luckExtremes(
  records: AllPlayRecord[],
): { luckiest: AllPlayRecord; unluckiest: AllPlayRecord } | null {
  if (records.length < 2) return null
  const sorted = [...records].sort((a, b) => b.luck - a.luck || a.seasonTeamId - b.seasonTeamId)
  return { luckiest: sorted[0], unluckiest: sorted[sorted.length - 1] }
}
