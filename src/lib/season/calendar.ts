/**
 * The season calendar — which kind of week a given week is.
 *
 * ONE place answers "is this a regular-season week or a playoff week, and if
 * it is a playoff week, which round". Everything downstream — the recap, the
 * Monday post, the bracket, the playoff forecast — branches on this instead of
 * each carrying its own idea of when the postseason starts.
 *
 * Why it exists: the weekly recap carries a Playoff Forecast and a cut line,
 * and both are meaningless once the regular season is over. Written as a rule
 * in a skill file ("stop doing this after week 13") it is a thing somebody has
 * to remember every December. Written here it is a thing the pipeline knows.
 *
 * Nothing in this file knows this league has thirteen regular-season weeks, six
 * playoff teams or a two-week final. All three are configuration, read from
 * `seasons` (§CLAUDE.md: nothing hardcoded to this league's shape).
 */

export interface SeasonShape {
  /** `seasons.regular_season_weeks`. The last week of the regular season. */
  regularSeasonWeeks: number
  /** `seasons.playoff_team_count`. Decides round count and byes. */
  playoffTeamCount: number
  /**
   * `seasons.playoff_round_lengths` — ESPN's
   * `playoffMatchupPeriodLengthByRound`. Round -> weeks it spans. Missing or
   * invalid rounds are one week. ESPN sends JSON, so the keys arrive as
   * strings; both forms are accepted because one of them will bite otherwise.
   */
  playoffRoundLengths?: Record<string | number, number>
}

export type SeasonPhase = 'PRESEASON' | 'REGULAR' | 'PLAYOFFS' | 'OFFSEASON'

export interface PlayoffRoundSpan {
  /** 1-based, counting forward from the first playoff round. */
  round: number
  /** "Quarterfinals", "Semifinals", "Championship" — named from the end. */
  name: string
  /** First week of the round. */
  week: number
  /** Last week of the round. Equal to `week` for a one-week round. */
  weekEnd: number
}

export interface WeekContext {
  week: number
  phase: SeasonPhase
  /** Playoff weeks only. */
  round: PlayoffRoundSpan | null
  /** Total playoff rounds for this shape. */
  totalRounds: number
  /** 1-based position of this week inside its round. 0 outside the playoffs. */
  weekOfRound: number
  /**
   * True when this week is the last of its round — the week it is decided.
   * In a two-week final, week one settles nothing and must not be written as
   * though it had.
   */
  decidesRound: boolean
  /** True when the round being played is the last one. */
  isFinalRound: boolean
  /** Last week of the postseason. */
  finalWeek: number
}

const ROUND_NAMES_FROM_END = ['Championship', 'Semifinals', 'Quarterfinals', 'First Round']

/** Name rounds backwards from the final, so the last is always the title game. */
function roundName(round: number, totalRounds: number): string {
  return ROUND_NAMES_FROM_END[totalRounds - round] ?? `Round ${round}`
}

/** How many rounds a field of this size needs, after padding to a power of two. */
export function playoffRoundCount(playoffTeamCount: number): number {
  if (playoffTeamCount < 2) return 0
  return Math.log2(2 ** Math.ceil(Math.log2(playoffTeamCount)))
}

/**
 * Every playoff round with the weeks it occupies.
 *
 * The bracket builds its games on top of this, so a round's week can never
 * disagree between the bracket and the calendar.
 */
export function playoffRounds(shape: SeasonShape): PlayoffRoundSpan[] {
  const total = playoffRoundCount(shape.playoffTeamCount)
  if (total === 0) return []

  const lengths = shape.playoffRoundLengths ?? {}
  const lengthOf = (round: number) => {
    const n = Number(lengths[round] ?? lengths[String(round)] ?? 1)
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1
  }

  const spans: PlayoffRoundSpan[] = []
  let week = shape.regularSeasonWeeks + 1
  for (let round = 1; round <= total; round++) {
    const span = lengthOf(round)
    spans.push({ round, name: roundName(round, total), week, weekEnd: week + span - 1 })
    week += span
  }
  return spans
}

/**
 * What kind of week this is.
 *
 * The one call every writer and every gather script makes before deciding what
 * it is looking at.
 */
export function describeWeek(week: number, shape: SeasonShape): WeekContext {
  const rounds = playoffRounds(shape)
  const finalWeek = rounds.length > 0 ? rounds[rounds.length - 1].weekEnd : shape.regularSeasonWeeks

  const base = {
    week,
    totalRounds: rounds.length,
    weekOfRound: 0,
    decidesRound: false,
    isFinalRound: false,
    finalWeek,
  }

  if (week < 1) return { ...base, phase: 'PRESEASON', round: null }
  if (week <= shape.regularSeasonWeeks) return { ...base, phase: 'REGULAR', round: null }

  const round = rounds.find((r) => week >= r.week && week <= r.weekEnd)
  if (!round) return { ...base, phase: 'OFFSEASON', round: null }

  return {
    ...base,
    phase: 'PLAYOFFS',
    round,
    weekOfRound: week - round.week + 1,
    decidesRound: week === round.weekEnd,
    isFinalRound: round.round === rounds.length,
  }
}

/**
 * The last week a week picker should offer.
 *
 * Both the scoreboard and the awards page used to stop at `regularSeasonWeeks`,
 * so through the 2026 quarterfinals the homepage sat on week 13 and the week 14
 * awards were published where nobody could open them.
 *
 * ⚠️ NOT SIMPLY `finalWeek`. ESPN files a multi-week round under one matchup
 * period, so the second week of a two-week final may never have rows of its
 * own. It is offered only once ESPN says the league is actually in it.
 */
export function lastSelectableWeek(shape: SeasonShape, currentWeek: number): number {
  const finalRound = playoffRounds(shape).at(-1)
  if (!finalRound) return shape.regularSeasonWeeks
  return Math.min(finalRound.weekEnd, Math.max(finalRound.week, currentWeek))
}

/**
 * Keep only regular-season games.
 *
 * Standings, records and the tiebreak rule are defined over the regular
 * season. A playoff result is a different kind of event and folding it into a
 * W-L column changes the meaning of every number beside it.
 */
export function regularSeasonOnly<T extends { week: number }>(
  games: T[], shape: SeasonShape,
): T[] {
  return games.filter((g) => g.week <= shape.regularSeasonWeeks)
}
