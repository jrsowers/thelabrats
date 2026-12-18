/**
 * Season-long lineup efficiency — how much of the roster a manager actually
 * used.
 *
 * The weekly awards already answer this one week at a time: The Mastermind for
 * the manager who got closest to his optimum, The Bench Bum for the one who
 * left the most behind. A season is a different claim. One week of 71% is a bad
 * Sunday; thirteen weeks of 83% is a manager, and it is the only honest answer
 * to "who managed their team worst", because it is the one measure of in-season
 * management that is entirely within the manager's control. It does not care
 * who he drafted, who he was scheduled against, or whether his running back
 * tore something in September. It cares what he did with what he had on
 * Saturday night.
 *
 * Built on `optimalLineup`, which solves the assignment exactly. Greedy is
 * wrong here and wrong in this league's exact shape — see that file.
 */
import { optimalLineup, pointsLeftOnBench, type OptimizerPlayer } from './optimize'

export interface EfficiencyWeek {
  seasonTeamId: number
  week: number
  /** Every rostered player, startable or not. Bench and IR included. */
  roster: OptimizerPlayer[]
  /** Points the manager actually started. */
  actual: number
}

export interface WeekEfficiency {
  week: number
  actual: number
  optimal: number
  /** optimal − actual, floored at zero. */
  left: number
}

export interface SeasonEfficiency {
  seasonTeamId: number
  /** Points started across the window. */
  actual: number
  /** Points the best legal lineup would have started. */
  optimal: number
  /** actual / optimal, 0–1. Null when no week had a scoreable roster. */
  efficiency: number | null
  /** Total points left on benches. */
  left: number
  weeksCounted: number
  /** The single worst week, by points left behind. Null when none counted. */
  worstWeek: WeekEfficiency | null
  /** The best week, by the same measure. Null when none counted. */
  bestWeek: WeekEfficiency | null
  byWeek: WeekEfficiency[]
}

/**
 * Efficiency for one team over the weeks supplied.
 *
 * ⚠️ A WEEK WHOSE OPTIMUM IS ZERO IS NOT A 0% WEEK, IT IS NOT A WEEK. A bye in
 * the fantasy sense, a roster that has not been ingested, a team eliminated and
 * emptied — all of them produce an optimum of zero, and dividing by it gives
 * either NaN or, worse, a confident 0% that goes straight into a sentence about
 * somebody's competence. Those weeks are skipped and `weeksCounted` says how
 * many survived, so a short window is visible rather than silently averaged in.
 */
export function teamEfficiency(
  seasonTeamId: number,
  weeks: EfficiencyWeek[],
  seats: number[],
): SeasonEfficiency {
  const byWeek: WeekEfficiency[] = []

  for (const week of weeks.filter((w) => w.seasonTeamId === seasonTeamId)) {
    const optimal = optimalLineup(week.roster, seats).total
    if (optimal <= 0) continue
    byWeek.push({
      week: week.week,
      actual: round2(week.actual),
      optimal: round2(optimal),
      left: round2(pointsLeftOnBench(optimal, week.actual)),
    })
  }

  byWeek.sort((a, b) => a.week - b.week)

  const actual = round2(byWeek.reduce((n, w) => n + w.actual, 0))
  const optimal = round2(byWeek.reduce((n, w) => n + w.optimal, 0))
  const ranked = [...byWeek].sort((a, b) => b.left - a.left || a.week - b.week)

  return {
    seasonTeamId,
    actual,
    optimal,
    efficiency: optimal > 0 ? actual / optimal : null,
    left: round2(byWeek.reduce((n, w) => n + w.left, 0)),
    weeksCounted: byWeek.length,
    worstWeek: ranked[0] ?? null,
    bestWeek: ranked[ranked.length - 1] ?? null,
    byWeek,
  }
}

/**
 * Every team, most efficient first.
 *
 * Sorted on the ratio rather than on points left behind, because those two
 * disagree and the ratio is the fairer one: the manager scoring 2,000 points a
 * season has more points available to leave on his bench, and ranking by the
 * raw total quietly punishes him for having a good roster.
 */
export function seasonEfficiency(
  weeks: EfficiencyWeek[],
  seats: number[],
): SeasonEfficiency[] {
  const teamIds = [...new Set(weeks.map((w) => w.seasonTeamId))]
  return teamIds
    .map((id) => teamEfficiency(id, weeks, seats))
    .sort((a, b) => (b.efficiency ?? -1) - (a.efficiency ?? -1) || a.seasonTeamId - b.seasonTeamId)
}

const round2 = (n: number): number => Math.round(n * 100) / 100
