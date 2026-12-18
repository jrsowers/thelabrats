/**
 * What a draft actually returned — the retrospective half of draft analysis.
 *
 * `analyze.ts` grades the decision: who was on the board, how far past his rank
 * somebody reached, what the market thought. That is the only honest thing to
 * compute in August, and it is a measure of process.
 *
 * This file grades the result, which is a different and less flattering
 * question. It asks how many points a manager's own picks went on to score
 * FOR HIM, in his own starting lineup, while they were still his. Those three
 * qualifiers are the whole file:
 *
 *   * "for him" — points a dropped player scores for the manager who claimed
 *     him are not a return on the draft, they are the cost of a mistake. They
 *     are counted separately, as `exportedPoints`, because that number is the
 *     better story in at least three cases a season.
 *   * "in his starting lineup" — a 30-point week on your bench did not win you
 *     anything. Draft capital you own and do not use is capital you wasted.
 *   * "while they were still his" — see the roster-week trap below.
 *
 * Pure, no I/O. Every figure a roast could cite is computed here and tested, so
 * the writing layer can only phrase it.
 */

export interface ReturnPick {
  /** Groups picks by manager. The draft's own `manager` string is fine. */
  manager: string
  /** The drafting team. Points only count for THIS team. */
  seasonTeamId: number
  /** Internal player id — the key `player_week_scores` is stored under. */
  playerId: number | null
  playerName: string
  position: string | null
  overallPick: number
  round: number
  /** ESPN's preseason average draft position. Null when unknown. */
  adp: number | null
}

/**
 * One player's week on one roster.
 *
 * ⚠️ THE ROSTER-WEEK TRAP. The obvious shape for this input is "player → total
 * points", joined to the draft by player. It is wrong in a way that is
 * invisible in the output: a manager who drafted a player in August, dropped
 * him in week 3 and watched a rival ride him to a title would be credited with
 * every point of it. Every row here carries the team that held the player THAT
 * WEEK, and attribution is `(playerId, seasonTeamId)` — never `playerId` alone.
 */
export interface RosterWeek {
  playerId: number
  seasonTeamId: number
  week: number
  points: number
  started: boolean
}

export interface PickReturn {
  pick: ReturnPick
  /** Points he scored in the drafting manager's STARTING lineup. */
  startedPoints: number
  /** Points he scored while on the drafting manager's roster, bench included. */
  rosteredPoints: number
  /** Points he scored for anybody else in the league after leaving. */
  exportedPoints: number
  /** Weeks he spent on the drafting manager's roster. */
  weeksHeld: number
  /** Weeks he was started by the drafting manager. */
  weeksStarted: number
  /**
   * adp − overallPick. **POSITIVE MEANS HE REACHED.**
   *
   * ⚠️ THE SIGN IS COUNTERINTUITIVE AND IT GOT WRITTEN DOWN BACKWARD ONCE
   * ALREADY. A high ADP is a LATE average draft position, so taking a player
   * whose ADP is 165 at pick 44 means taking him a hundred and twenty-one
   * picks before the market would have — a reach, not a bargain. The first
   * version of this comment said "he lasted past where the market had him",
   * which is the opposite, and it would have published a sentence calling the
   * most aggressive drafter in the league its most disciplined one.
   *
   * `analyze.ts` already settled this convention for `reachSlots`: positive =
   * reached. Same here. Negative is the bargain.
   */
  adpSlots: number | null
}

export interface ManagerReturn {
  manager: string
  seasonTeamId: number
  picks: number
  /** THE headline figure: own picks, own lineup. */
  startedPoints: number
  rosteredPoints: number
  /** Points this manager's picks scored for other managers. */
  exportedPoints: number
  /** Of `picks × weeks`, how many player-weeks he actually kept. */
  weeksHeld: number
  weeksPossible: number
  /**
   * Σ(adp − pick) across picks with a known ADP. **Positive = reached, in
   * aggregate.** The league's measure of draft-day impatience: how many slots
   * early, in total, a manager took the players he wanted.
   */
  adpSlots: number
  /** Share of his own starting-lineup points that came from his own draft. */
  perPick: PickReturn[]
}

export interface DraftReturnInput {
  picks: ReturnPick[]
  rosterWeeks: RosterWeek[]
  /** Weeks in the window being graded, for `weeksPossible`. */
  weeks: number
}

const key = (playerId: number, seasonTeamId: number) => `${playerId}:${seasonTeamId}`

/**
 * Grade every pick, then every manager.
 *
 * ⚠️ PASS A SINGLE, CONSISTENT WINDOW. A draft is graded over the regular
 * season, because that is the stretch every team played the same amount of.
 * Including playoff weeks rewards the four teams still alive for being alive,
 * which is circular: the question is which draft got them there.
 */
export function draftReturn({ picks, rosterWeeks, weeks }: DraftReturnInput): ManagerReturn[] {
  const started = new Map<string, number>()
  const rostered = new Map<string, number>()
  const heldWeeks = new Map<string, number>()
  const startedWeeks = new Map<string, number>()
  const leagueTotal = new Map<number, number>()

  for (const row of rosterWeeks) {
    const k = key(row.playerId, row.seasonTeamId)
    rostered.set(k, (rostered.get(k) ?? 0) + row.points)
    heldWeeks.set(k, (heldWeeks.get(k) ?? 0) + 1)
    if (row.started) {
      started.set(k, (started.get(k) ?? 0) + row.points)
      startedWeeks.set(k, (startedWeeks.get(k) ?? 0) + 1)
    }
    leagueTotal.set(row.playerId, (leagueTotal.get(row.playerId) ?? 0) + row.points)
  }

  const byManager = new Map<string, ManagerReturn>()

  for (const pick of picks) {
    const k = pick.playerId == null ? null : key(pick.playerId, pick.seasonTeamId)
    const rosteredPoints = k ? (rostered.get(k) ?? 0) : 0
    const anywhere = pick.playerId == null ? 0 : (leagueTotal.get(pick.playerId) ?? 0)

    const detail: PickReturn = {
      pick,
      startedPoints: k ? (started.get(k) ?? 0) : 0,
      rosteredPoints,
      // Points scored in this league by this player that his drafter did not
      // own. Floored at zero: the two sides come from the same rows, so a
      // negative is impossible, but a published number should not depend on
      // that staying true after somebody edits the ingest.
      exportedPoints: Math.max(0, anywhere - rosteredPoints),
      weeksHeld: k ? (heldWeeks.get(k) ?? 0) : 0,
      weeksStarted: k ? (startedWeeks.get(k) ?? 0) : 0,
      adpSlots: pick.adp == null ? null : pick.adp - pick.overallPick,
    }

    const row = byManager.get(pick.manager) ?? {
      manager: pick.manager,
      seasonTeamId: pick.seasonTeamId,
      picks: 0,
      startedPoints: 0, rosteredPoints: 0, exportedPoints: 0,
      weeksHeld: 0, weeksPossible: 0,
      adpSlots: 0,
      perPick: [],
    }
    row.picks++
    row.startedPoints += detail.startedPoints
    row.rosteredPoints += detail.rosteredPoints
    row.exportedPoints += detail.exportedPoints
    row.weeksHeld += detail.weeksHeld
    row.weeksPossible += weeks
    row.adpSlots += detail.adpSlots ?? 0
    row.perPick.push(detail)
    byManager.set(pick.manager, row)
  }

  for (const row of byManager.values()) {
    row.startedPoints = round2(row.startedPoints)
    row.rosteredPoints = round2(row.rosteredPoints)
    row.exportedPoints = round2(row.exportedPoints)
    row.adpSlots = round2(row.adpSlots)
    // Best return first within a manager, so "his best pick" is perPick[0].
    row.perPick.sort((a, b) =>
      b.startedPoints - a.startedPoints || a.pick.overallPick - b.pick.overallPick)
  }

  return [...byManager.values()].sort((a, b) => b.startedPoints - a.startedPoints)
}

const round2 = (n: number): number => Math.round(n * 100) / 100

/**
 * The picks that most and least repaid where they were taken.
 *
 * Value per slot, deliberately: 200 points from the first overall pick is the
 * job, and 200 points from the 180th is a heist. Restricted to picks the
 * manager actually held for at least `minWeeks`, because a player dropped in
 * week 2 says nothing about the draft — it says something about the manager,
 * which is a different section.
 */
export function pickExtremes(
  returns: ManagerReturn[],
  { minWeeks = 1, limit = 5 }: { minWeeks?: number; limit?: number } = {},
): { steals: PickReturn[]; busts: PickReturn[] } {
  const all = returns
    .flatMap((r) => r.perPick)
    .filter((p) => p.weeksHeld >= minWeeks)

  const byValue = [...all].sort((a, b) =>
    b.startedPoints - a.startedPoints || a.pick.overallPick - b.pick.overallPick)

  // A bust is an EARLY pick that returned nothing, so rank by how early. The
  // first version sorted every pick by points ascending and produced a list of
  // round-15 kickers, which is not a bust, that is a round-15 kicker.
  const busts = [...all]
    .sort((a, b) => a.pick.overallPick - b.pick.overallPick)
    .slice(0, Math.min(all.length, returns.length * 4))
    .sort((a, b) => a.startedPoints - b.startedPoints)

  return {
    steals: byValue.filter((p) => p.pick.overallPick > returns.length).slice(0, limit),
    busts: busts.slice(0, limit),
  }
}
