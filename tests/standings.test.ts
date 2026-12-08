/**
 * Standings engine tests (§42). This is a high-consequence calculation — an
 * award or playoff seed built on a wrong record is a failed feature (§66).
 */
import { describe, it, expect } from 'vitest'
import {
  computeStandings, computeMovement, latestCompletedWeek, computePlayoffStatus,
  reconcileWithEspn, rankedForWeek, movementBetween, rankChangeBetween,
  rankMovementFor,
  type StandingsInput, type TeamMeta, type EspnSeedInput, type SeedHistory,
} from '@/lib/standings/compute'

const teams: TeamMeta[] = [1, 2, 3, 4].map((id) => ({ seasonTeamId: id, name: `Team ${id}` }))

const game = (
  week: number, home: number, away: number, hs: number, as: number, status = 'FINAL',
): StandingsInput => ({
  week, homeTeamId: home, awayTeamId: away, homeScore: hs, awayScore: as, status,
})

describe('computeStandings', () => {
  it('lists every team even before a game is played', () => {
    const rows = computeStandings([], teams, 1)
    expect(rows).toHaveLength(4)
    expect(rows.every((r) => r.gamesPlayed === 0 && r.streak === null)).toBe(true)
  })

  it('records wins, losses and points on both sides of a result', () => {
    const rows = computeStandings([game(1, 1, 2, 120, 100)], teams, 1)
    const t1 = rows.find((r) => r.seasonTeamId === 1)!
    const t2 = rows.find((r) => r.seasonTeamId === 2)!
    expect([t1.wins, t1.losses, t1.pointsFor, t1.pointsAgainst]).toEqual([1, 0, 120, 100])
    expect([t2.wins, t2.losses, t2.pointsFor, t2.pointsAgainst]).toEqual([0, 1, 100, 120])
  })

  it('counts a tie as half a win', () => {
    const rows = computeStandings([game(1, 1, 2, 110, 110)], teams, 1)
    const t1 = rows.find((r) => r.seasonTeamId === 1)!
    expect(t1.ties).toBe(1)
    expect(t1.winPct).toBe(0.5)
  })

  it('ignores games that are not final', () => {
    const rows = computeStandings([game(1, 1, 2, 120, 100, 'LIVE')], teams, 1)
    expect(rows.every((r) => r.gamesPlayed === 0)).toBe(true)
  })

  it('ignores games beyond the requested week', () => {
    const games = [game(1, 1, 2, 120, 100), game(2, 1, 3, 90, 130)]
    const t1 = computeStandings(games, teams, 1).find((r) => r.seasonTeamId === 1)!
    expect([t1.wins, t1.losses]).toEqual([1, 0])
  })

  it('breaks a record tie on points for when they have not met', () => {
    // Both 1-0 and have not played each other, so points for decides.
    const rows = computeStandings([game(1, 1, 2, 101, 100), game(1, 3, 4, 150, 100)], teams, 1)
    expect(rows[0].seasonTeamId).toBe(3)
    expect(rows[1].seasonTeamId).toBe(1)
    expect(rows[0].tiebreakNote).toMatch(/Points for/)
  })

  it('is deterministic when record and points are identical', () => {
    const games = [game(1, 1, 2, 120, 100), game(1, 3, 4, 120, 100)]
    const a = computeStandings(games, teams, 1).map((r) => r.seasonTeamId)
    const b = computeStandings(games, teams, 1).map((r) => r.seasonTeamId)
    expect(a).toEqual(b)
  })

  it('counts only the current run for a streak', () => {
    const games = [
      game(1, 1, 2, 120, 100), // W
      game(2, 1, 3, 90, 130),  // L
      game(3, 1, 4, 140, 100), // W
      game(4, 1, 2, 130, 100), // W
    ]
    const t1 = computeStandings(games, teams, 4).find((r) => r.seasonTeamId === 1)!
    expect(t1.streak).toEqual({ type: 'W', count: 2 })
  })

  it('assigns ranks 1..n with no gaps or duplicates', () => {
    const rows = computeStandings([game(1, 1, 2, 120, 100), game(1, 3, 4, 130, 90)], teams, 1)
    expect(rows.map((r) => r.rank)).toEqual([1, 2, 3, 4])
  })
})

describe('head-to-head tiebreaker', () => {
  it('beats points for in a two-way tie', () => {
    // Both finish 1-1. Team 2 scored far more overall, but team 1 won the
    // head-to-head — head-to-head must win, or the league's stated rule is wrong.
    const games = [
      game(1, 1, 2, 100, 90),   // team 1 beats team 2
      game(2, 1, 3, 80, 200),   // team 1 loses badly
      game(2, 2, 4, 300, 100),  // team 2 wins big, inflating its points for
    ]
    const rows = computeStandings(games, teams, 2)
    const t1 = rows.findIndex((r) => r.seasonTeamId === 1)
    const t2 = rows.findIndex((r) => r.seasonTeamId === 2)
    const p1 = rows.find((r) => r.seasonTeamId === 1)!
    const p2 = rows.find((r) => r.seasonTeamId === 2)!

    expect(p1.winPct).toBe(p2.winPct)
    expect(p2.pointsFor).toBeGreaterThan(p1.pointsFor)
    expect(t1).toBeLessThan(t2)
    expect(p1.tiebreakNote).toMatch(/Head-to-head/)
  })

  it('uses a mini round-robin for a three-way tie', () => {
    // Teams 1, 2 and 3 all finish 2-2, each having played the other two once.
    // Inside the group: 1 goes 2-0, 2 goes 1-1, 3 goes 0-2.
    //
    // The outside games are not padding. They equalize the records — without
    // them these teams finish 2-1, 1-2 and 0-3 and there is no tie to break,
    // which is how this test passed for a season without exercising the rule.
    // They also give team 3 the most points in the league, so points-for would
    // reverse the order and only head-to-head produces [1, 2, 3].
    //
    // Two outside opponents, not one: a single opponent absorbing all six of
    // these results finishes 3-3 itself, joins the tie as a fourth team, and
    // breaks the equal-meetings precondition it was supposed to set up.
    const wider: TeamMeta[] = [1, 2, 3, 4, 5].map((id) => ({ seasonTeamId: id, name: `Team ${id}` }))
    const games = [
      game(1, 1, 2, 120, 100), // 1 beats 2
      game(2, 1, 3, 120, 100), // 1 beats 3
      game(3, 2, 3, 120, 100), // 2 beats 3
      game(4, 4, 1, 150, 80), game(5, 4, 1, 150, 80),   // 1 drops two
      game(6, 2, 4, 150, 80), game(7, 5, 2, 150, 80),   // 2 splits two
      game(8, 3, 5, 400, 100), game(9, 3, 5, 400, 100), // 3 wins two, huge
    ]
    const rows = computeStandings(games, wider, 9)
      .filter((r) => r.seasonTeamId !== 4 && r.seasonTeamId !== 5)
    expect(rows.map((r) => r.wins)).toEqual([2, 2, 2])
    expect(rows.map((r) => r.seasonTeamId)).toEqual([1, 2, 3])
    expect(rows[0].tiebreakKind).toBe('HEAD_TO_HEAD')
    // Points for would have said the opposite.
    expect(rows[2].pointsFor).toBeGreaterThan(rows[0].pointsFor)
  })

  it('falls back to points for when tied teams never met', () => {
    const games = [game(1, 1, 3, 150, 100), game(1, 2, 4, 120, 100)]
    const rows = computeStandings(games, teams, 1)
    expect(rows[0].seasonTeamId).toBe(1) // 150 PF beats 120 PF
    expect(rows[0].tiebreakNote).toMatch(/Points for/)
  })
})

describe('computePlayoffStatus', () => {
  const big: TeamMeta[] = Array.from({ length: 6 }, (_, i) => ({
    seasonTeamId: i + 1, name: `Team ${i + 1}`,
  }))

  it('clinches nobody while everyone can still catch up', () => {
    const rows = computeStandings([game(1, 1, 2, 120, 100)], big, 1)
    const status = computePlayoffStatus(rows, 13, 1, 4)
    expect([...status.values()].some((s) => s === 'CLINCHED')).toBe(false)
  })

  it('clinches when no rival can reach the team even by winning out', () => {
    // Final week played: 4 spots, 6 teams, nothing left to play.
    const games = [
      game(1, 1, 2, 120, 100), game(2, 1, 3, 120, 100), game(3, 1, 4, 120, 100),
      game(1, 5, 6, 120, 100),
    ]
    const rows = computeStandings(games, big, 3)
    const status = computePlayoffStatus(rows, 3, 3, 4) // season over
    expect(status.get(1)).toBe('CLINCHED')
  })

  it('never claims a clinch that is not certain', () => {
    // Plenty of season left — a 1-0 start cannot guarantee anything.
    const rows = computeStandings([game(1, 1, 2, 120, 100)], big, 1)
    const status = computePlayoffStatus(rows, 13, 1, 2)
    expect(status.get(1)).not.toBe('CLINCHED')
  })

  it('eliminates a team that cannot reach the cut', () => {
    // Team 2 loses out with no games left; four rivals are already ahead.
    const games = [
      game(1, 1, 2, 120, 100), game(2, 3, 2, 120, 100),
      game(3, 4, 2, 120, 100), game(1, 5, 6, 120, 100),
      game(2, 5, 6, 120, 100), game(3, 5, 6, 120, 100),
    ]
    const rows = computeStandings(games, big, 3)
    const status = computePlayoffStatus(rows, 3, 3, 2)
    expect(status.get(2)).toBe('ELIMINATED')
  })

  it('resolves every team exactly once the season is over', () => {
    // Nothing left to play: the table is final, so rank alone decides. Teams
    // tied on wins must still resolve — the tiebreaker already ordered them.
    const games = [
      game(1, 1, 2, 120, 100), game(1, 3, 4, 120, 100), game(1, 5, 6, 120, 100),
      game(2, 1, 3, 120, 100), game(2, 2, 4, 120, 100), game(2, 5, 6, 120, 100),
    ]
    const rows = computeStandings(games, big, 2)
    const status = computePlayoffStatus(rows, 2, 2, 3) // season complete
    expect([...status.values()].filter((s) => s === 'CLINCHED')).toHaveLength(3)
    expect([...status.values()].filter((s) => s === 'ELIMINATED')).toHaveLength(3)
    expect([...status.values()]).not.toContain('BUBBLE')
    // The clinched three must be exactly the top three ranks.
    expect(rows.slice(0, 3).every((r) => status.get(r.seasonTeamId) === 'CLINCHED')).toBe(true)
  })

  it('marks teams below the line but still alive as bubble', () => {
    const games = [game(1, 1, 2, 120, 100), game(1, 3, 4, 120, 100)]
    const rows = computeStandings(games, big, 1)
    const status = computePlayoffStatus(rows, 13, 1, 2)
    expect([...status.values()]).toContain('BUBBLE')
  })
})

describe('computeMovement', () => {
  it('returns nothing in week 1 — there is no prior week', () => {
    expect(computeMovement([game(1, 1, 2, 120, 100)], teams, 1).size).toBe(0)
  })

  it('reports a climb as positive and a slide as negative', () => {
    const games = [
      // Week 1: team 2 and 4 win, so 1 and 3 sit at the bottom.
      game(1, 1, 2, 100, 120),
      game(1, 3, 4, 100, 130),
      // Week 2: team 1 wins big, team 4 loses.
      game(2, 1, 4, 200, 100),
      game(2, 3, 2, 100, 110),
    ]
    const move = computeMovement(games, teams, 2)
    const after = computeStandings(games, teams, 2)
    const before = computeStandings(games, teams, 1)

    for (const row of after) {
      const priorRank = before.find((r) => r.seasonTeamId === row.seasonTeamId)!.rank
      expect(move.get(row.seasonTeamId)).toBe(priorRank - row.rank)
    }
    // Movement across the table must net to zero — every climb is someone's slide.
    expect([...move.values()].reduce((a, b) => a + b, 0)).toBe(0)
  })

  it('reports nothing when the prior week had no completed games', () => {
    const games = [game(1, 1, 2, 120, 100, 'SCHEDULED'), game(2, 1, 2, 120, 100)]
    expect(computeMovement(games, teams, 2).size).toBe(0)
  })
})

describe('latestCompletedWeek', () => {
  it('is 0 before anything is final', () => {
    expect(latestCompletedWeek([game(1, 1, 2, 0, 0, 'SCHEDULED')])).toBe(0)
  })
  it('ignores live games in progress', () => {
    expect(latestCompletedWeek([game(1, 1, 2, 120, 100), game(2, 1, 3, 50, 40, 'LIVE')])).toBe(1)
  })
})

describe('reconcileWithEspn', () => {
  const rows = computeStandings(
    [game(1, 1, 2, 120, 100), game(1, 3, 4, 90, 130)],
    teams, 1,
  )
  const espn = (
    overrides: Partial<Record<number, Partial<EspnSeedInput>>> = {},
  ): EspnSeedInput[] =>
    rows.map((r, i) => ({
      seasonTeamId: r.seasonTeamId,
      // Deliberately the reverse of our order, so a test that claims ESPN won
      // cannot pass by coincidence.
      playoffSeed: rows.length - i,
      wins: r.wins,
      losses: r.losses,
      ties: r.ties,
      ...overrides[r.seasonTeamId],
    }))

  it('reorders and reranks to ESPN once games have been played', () => {
    const out = reconcileWithEspn(rows, espn(), 1)
    expect(out.usedEspnSeeds).toBe(true)
    expect(out.rows.map((r) => r.rank)).toEqual([1, 2, 3, 4])
    expect(out.rows.map((r) => r.seasonTeamId)).toEqual(
      [...rows].reverse().map((r) => r.seasonTeamId),
    )
  })

  it('ignores ESPN seeds before a game is final', () => {
    // Preseason ESPN fills playoffSeed with reverse draft order. Using it would
    // put the last drafting team on top of an all-zero table.
    const out = reconcileWithEspn(rows, espn(), 0)
    expect(out.usedEspnSeeds).toBe(false)
    expect(out.rows).toEqual(rows)
  })

  it('ignores a partial seed set rather than half-reordering', () => {
    const out = reconcileWithEspn(rows, espn({ 1: { playoffSeed: null } }), 1)
    expect(out.usedEspnSeeds).toBe(false)
    expect(out.rows).toEqual(rows)
  })

  it('ignores duplicated seeds', () => {
    const out = reconcileWithEspn(rows, espn({ 1: { playoffSeed: 2 } }), 1)
    expect(out.usedEspnSeeds).toBe(false)
  })

  it('falls back to our order when ESPN has nothing to say', () => {
    const out = reconcileWithEspn(rows, [], 1)
    expect(out.usedEspnSeeds).toBe(false)
    expect(out.rows).toEqual(rows)
    expect(out.recordMismatches).toEqual([])
  })

  it('reports a record ESPN disagrees with', () => {
    const out = reconcileWithEspn(rows, espn({ 2: { wins: 9 } }), 1)
    expect(out.recordMismatches).toEqual([2])
  })

  it('reports a mismatch without letting it block the reseed', () => {
    const out = reconcileWithEspn(rows, espn({ 2: { losses: 7 } }), 1)
    expect(out.recordMismatches).toEqual([2])
    expect(out.usedEspnSeeds).toBe(true)
  })
})

describe('the table and its arrows come from one source', () => {
  // The bug this guards: /standings displayed ESPN's playoff seeds while the
  // movement arrows diffed our own engine's ranks. After week 2 of 2026 that
  // rendered Doug Rotman at rank 6 with a "down 6" arrow — a delta measured
  // against a table nobody could see — and six of twelve arrows were wrong.
  // The Free Fallin' award, reading the same computed ranks, named the
  // third-biggest faller as the biggest.
  const four: TeamMeta[] = Array.from({ length: 4 }, (_, i) => ({
    seasonTeamId: i + 1, name: `T${i + 1}`,
  }))

  // Week 1: 1 beats 2, 3 beats 4. Week 2: 2 beats 1, 4 beats 3.
  const matchups: StandingsInput[] = [
    { week: 1, homeTeamId: 1, awayTeamId: 2, homeScore: 120, awayScore: 100, status: 'FINAL' },
    { week: 1, homeTeamId: 3, awayTeamId: 4, homeScore: 110, awayScore: 90, status: 'FINAL' },
    { week: 2, homeTeamId: 2, awayTeamId: 1, homeScore: 130, awayScore: 100, status: 'FINAL' },
    { week: 2, homeTeamId: 4, awayTeamId: 3, homeScore: 140, awayScore: 100, status: 'FINAL' },
  ]

  // ESPN seeds that deliberately DISAGREE with what our engine would compute,
  // which is the only condition under which the old bug was visible.
  const seeds: SeedHistory = new Map([
    [1, new Map([[1, 4], [2, 3], [3, 2], [4, 1]])],
    [2, new Map([[1, 1], [2, 2], [3, 3], [4, 4]])],
  ])

  it('prefers ESPN seeds when the week has a complete set', () => {
    const { rows, source } = rankedForWeek(matchups, four, 2, seeds)
    expect(source).toBe('espn')
    expect(rows.map((r) => r.seasonTeamId)).toEqual([1, 2, 3, 4])
  })

  it('falls back to the computed table when seeds are missing', () => {
    const { source } = rankedForWeek(matchups, four, 2, new Map())
    expect(source).toBe('computed')
  })

  it('refuses a partial seed set rather than mixing two rulebooks', () => {
    // Half a table from each source is the exact failure mode being guarded.
    const partial: SeedHistory = new Map([[2, new Map([[1, 1], [2, 2]])]])
    expect(rankedForWeek(matchups, four, 2, partial).source).toBe('computed')
  })

  it('refuses duplicate seeds, which cannot be a real table', () => {
    const dupes: SeedHistory = new Map([
      [2, new Map([[1, 1], [2, 1], [3, 3], [4, 4]])],
    ])
    expect(rankedForWeek(matchups, four, 2, dupes).source).toBe('computed')
  })

  it('THE INVARIANT: every arrow reconciles against the displayed ranks', () => {
    // For each source in turn, the delta must equal prior rank minus displayed
    // rank IN THAT SAME TABLE. Under the old code this failed for ESPN seeds,
    // because the deltas were computed elsewhere.
    for (const history of [seeds, new Map() as SeedHistory]) {
      const prev = rankedForWeek(matchups, four, 1, history)
      const now = rankedForWeek(matchups, four, 2, history)
      expect(prev.source).toBe(now.source)

      const movement = movementBetween(prev.rows, now.rows)
      const priorRank = new Map(prev.rows.map((r) => [r.seasonTeamId, r.rank]))

      for (const row of now.rows) {
        expect(movement.get(row.seasonTeamId)).toBe(
          priorRank.get(row.seasonTeamId)! - row.rank,
        )
      }
    }
  })

  it('rankChangeBetween names the same two ranks the arrows imply', () => {
    // Free Fallin' prints "from X to Y". Those have to be the ranks the
    // standings page shows, or the two pages contradict each other in public.
    const prev = rankedForWeek(matchups, four, 1, seeds)
    const now = rankedForWeek(matchups, four, 2, seeds)
    const movement = movementBetween(prev.rows, now.rows)

    for (const change of rankChangeBetween(prev.rows, now.rows)) {
      expect(change.from - change.to).toBe(movement.get(change.seasonTeamId))
      expect(change.to).toBe(
        now.rows.find((r) => r.seasonTeamId === change.seasonTeamId)!.rank,
      )
    }
  })

  it('reports no movement into a week with no prior table', () => {
    // Week 0 is not a table, it is an empty list — so no team appears on both
    // sides and nothing is reported as having moved. Returning a ZEROED table
    // instead would be worse: every team would render an arrow claiming it
    // held a rank in a week that was never played.
    const prev = rankedForWeek(matchups, four, 0, seeds)
    expect(prev.rows).toEqual([])
    const now = rankedForWeek(matchups, four, 1, seeds)
    expect(movementBetween(prev.rows, now.rows).size).toBe(0)
  })
})

describe('movement is withheld when two weeks cannot share a rulebook', () => {
  const four: TeamMeta[] = Array.from({ length: 4 }, (_, i) => ({
    seasonTeamId: i + 1, name: `T${i + 1}`,
  }))
  const matchups: StandingsInput[] = [
    { week: 1, homeTeamId: 1, awayTeamId: 2, homeScore: 120, awayScore: 100, status: 'FINAL' },
    { week: 1, homeTeamId: 3, awayTeamId: 4, homeScore: 110, awayScore: 90, status: 'FINAL' },
    { week: 2, homeTeamId: 2, awayTeamId: 1, homeScore: 130, awayScore: 100, status: 'FINAL' },
    { week: 2, homeTeamId: 4, awayTeamId: 3, homeScore: 140, awayScore: 100, status: 'FINAL' },
  ]

  it('returns null when only the LATER week has ESPN seeds', () => {
    // The real 2026 situation: ESPN seeds were first captured on 2026-09-22,
    // so week 2 has a table and week 1 never will. Diffing across them would
    // measure an ESPN rank against a computed one — the original bug, with the
    // sign flipped. No arrow is the correct output.
    const onlyWeek2: SeedHistory = new Map([
      [2, new Map([[1, 1], [2, 2], [3, 3], [4, 4]])],
    ])
    expect(rankMovementFor(matchups, four, 2, onlyWeek2)).toBeNull()
  })

  it('returns null when only the EARLIER week has ESPN seeds', () => {
    const onlyWeek1: SeedHistory = new Map([
      [1, new Map([[1, 1], [2, 2], [3, 3], [4, 4]])],
    ])
    expect(rankMovementFor(matchups, four, 2, onlyWeek1)).toBeNull()
  })

  it('reports movement when both weeks have ESPN seeds', () => {
    const both: SeedHistory = new Map([
      [1, new Map([[1, 4], [2, 3], [3, 2], [4, 1]])],
      [2, new Map([[1, 1], [2, 2], [3, 3], [4, 4]])],
    ])
    const out = rankMovementFor(matchups, four, 2, both)
    expect(out?.source).toBe('espn')
    expect(out?.movement.get(1)).toBe(3)
    expect(out?.movement.get(4)).toBe(-3)
  })

  it('reports movement when NEITHER week has ESPN seeds', () => {
    // Both computed is also one rulebook, and perfectly valid.
    const out = rankMovementFor(matchups, four, 2, new Map())
    expect(out?.source).toBe('computed')
    expect(out?.movement.size).toBe(4)
  })

  it('returns null for week 1, which has no prior table at all', () => {
    expect(rankMovementFor(matchups, four, 1, new Map())).toBeNull()
  })

  it('the changes it reports agree with the movement it reports', () => {
    // Free Fallin' prints "from X to Y" off `changes`; the arrows use
    // `movement`. They come from one call so they cannot drift apart.
    const out = rankMovementFor(matchups, four, 2, new Map())!
    for (const c of out.changes) {
      expect(c.from - c.to).toBe(out.movement.get(c.seasonTeamId))
    }
  })
})

/* ============================================================
   ESPN's tiebreak rule, pinned to the season that exposed it
   ============================================================ */

/**
 * The 2026 regular season ended with four teams on 7-6 and two playoff places
 * left. The engine got it wrong, and the way it was wrong is worth preserving:
 * it scored one mini round-robin across the whole group and sorted once, which
 * disagreed with ESPN on SEVEN of twelve seeds and would have put Mike in the
 * playoffs instead of Evan. Only `reconcileWithEspn` handing the order to
 * ESPN's own seeds kept the wrong table off the site.
 *
 * ESPN's actual rule has two parts the old code had neither of:
 *
 *   1. Head-to-head applies only when every pair in the group has met the SAME
 *      number of times. These four had not — Evan and Colin played four games
 *      inside the group, Mike and Bree three.
 *   2. The tie is resolved ONE SEED AT A TIME. Removing a team can change
 *      whether head-to-head is available to whoever is left.
 *
 * So two different rules decided the two teams that got in: Evan took the fifth
 * seed on total points while 1-3 head-to-head against the teams he was placed
 * above, and Colin took the sixth on head-to-head with the second-fewest points
 * of the four. No single sort over the group produces that order — which is the
 * whole reason this cannot be a comparator.
 */
describe('the 2026 four-way tie for the last two playoff places', () => {
  const EVAN = 1, COLIN = 2, MIKE = 3, BREE = 4

  /** Every game the four played against each other, verbatim. */
  const GROUP_GAMES: StandingsInput[] = [
    game(1, COLIN, EVAN, 118.12, 102.38),
    game(3, COLIN, MIKE, 143.34, 92.26),
    game(3, BREE, EVAN, 125.40, 115.06),
    game(5, BREE, MIKE, 95.14, 122.14),
    game(6, MIKE, EVAN, 113.50, 91.46),
    game(11, COLIN, BREE, 114.28, 98.66),
    game(12, EVAN, COLIN, 158.86, 113.88),
  ]

  /** Where each of them actually finished the regular season. */
  const FINAL: Record<number, { wins: number; losses: number; pointsFor: number }> = {
    [EVAN]: { wins: 7, losses: 6, pointsFor: 1780.04 },
    [COLIN]: { wins: 7, losses: 6, pointsFor: 1615.94 },
    [MIKE]: { wins: 7, losses: 6, pointsFor: 1389.14 },
    [BREE]: { wins: 7, losses: 6, pointsFor: 1522.74 },
  }

  /**
   * Pad each team out to its real 13-game record and real points-for total with
   * games against throwaway opponents, so the fixture carries the season's
   * actual numbers rather than numbers chosen to make a point. Each filler
   * opponent is used once, so none of them lands on 7-6 and joins the tie.
   * Arithmetic in cents, because floating-point sums of 1780.04 do not land.
   */
  const build = () => {
    const games = [...GROUP_GAMES]
    const extras: TeamMeta[] = []
    let filler = 100

    for (const id of [EVAN, COLIN, MIKE, BREE]) {
      const own = GROUP_GAMES.filter((g) => g.homeTeamId === id || g.awayTeamId === id)
      let wins = 0, losses = 0, cents = 0
      for (const g of own) {
        const mine = g.homeTeamId === id ? g.homeScore : g.awayScore
        const theirs = g.homeTeamId === id ? g.awayScore : g.homeScore
        cents += Math.round(mine * 100)
        if (mine > theirs) wins++
        else losses++
      }

      const need = FINAL[id]
      const addWins = need.wins - wins
      const addLosses = need.losses - losses
      const n = addWins + addLosses
      let remaining = Math.round(need.pointsFor * 100) - cents
      const per = Math.floor(remaining / n)

      for (let k = 0; k < n; k++) {
        const mine = (k === n - 1 ? remaining : per) / 100
        remaining -= Math.round(mine * 100)
        const opponent = filler++
        extras.push({ seasonTeamId: opponent, name: `Filler ${opponent}` })
        // A win scores one point more than the opponent, a loss one less.
        const theirs = k < addWins ? mine - 1 : mine + 1
        games.push(game(13, id, opponent, mine, theirs))
      }
    }

    const metas: TeamMeta[] = [
      ...[EVAN, COLIN, MIKE, BREE].map((id) => ({ seasonTeamId: id, name: `Team ${id}` })),
      ...extras,
    ]
    return { games, metas }
  }

  const standings = () => {
    const { games, metas } = build()
    const rows = computeStandings(games, metas, 13)
    return rows.filter((r) => [EVAN, COLIN, MIKE, BREE].includes(r.seasonTeamId))
  }

  it('reproduces the real records and points-for totals', () => {
    // Guards the fixture: if the padding drifts, every assertion below is
    // testing a season that did not happen.
    for (const row of standings()) {
      const want = FINAL[row.seasonTeamId]
      expect(row.wins, `wins for ${row.seasonTeamId}`).toBe(want.wins)
      expect(row.losses, `losses for ${row.seasonTeamId}`).toBe(want.losses)
      expect(row.pointsFor, `points for ${row.seasonTeamId}`).toBeCloseTo(want.pointsFor, 2)
    }
  })

  it('seeds them exactly as ESPN did: Evan, Colin, Mike, Bree', () => {
    expect(standings().map((r) => r.seasonTeamId)).toEqual([EVAN, COLIN, MIKE, BREE])
  })

  it('is not the order a single sort produces, either way', () => {
    const order = standings().map((r) => r.seasonTeamId)
    // Points for alone would be Evan, Colin, Bree, Mike — Mike and Bree swapped.
    expect(order).not.toEqual([EVAN, COLIN, BREE, MIKE])
    // One mini round-robin across all four would be Colin, Mike, Evan, Bree,
    // which is what the old implementation did and is wrong at the cut line.
    expect(order).not.toEqual([COLIN, MIKE, EVAN, BREE])
  })

  it('puts Evan in on points because the four had not met equally', () => {
    const evan = standings()[0]
    expect(evan.seasonTeamId).toBe(EVAN)
    expect(evan.tiebreakKind).toBe('POINTS_FOR')
  })

  it('never shows a head-to-head note for a team head-to-head did not place', () => {
    // The visible bug: Evan held the fifth seed captioned "Head-to-head 1-3 vs
    // tied teams" while Colin sat below him reading 3-1. A caption that
    // contradicts the order it sits in is worse than no caption.
    const evan = standings()[0]
    expect(evan.tiebreakNote ?? '').not.toMatch(/head-to-head/i)
  })

  it('puts Colin in on head-to-head once Evan is out of the group', () => {
    // The three left had each played the other two exactly twice, so the rule
    // that was unavailable to the four of them was available to the three.
    const colin = standings()[1]
    expect(colin.seasonTeamId).toBe(COLIN)
    expect(colin.tiebreakKind).toBe('HEAD_TO_HEAD')
    expect(colin.tiebreakNote).toMatch(/2-0/)
  })

  it('separates Mike and Bree on the one game they played', () => {
    // Bree outscored Mike by 133.60 across the season and finished behind him
    // on week 5 alone. That is the rule working, not the rule failing.
    const [mike, bree] = standings().slice(2)
    expect(mike.seasonTeamId).toBe(MIKE)
    expect(bree.seasonTeamId).toBe(BREE)
    expect(bree.pointsFor).toBeGreaterThan(mike.pointsFor)
    expect(mike.tiebreakKind).toBe('HEAD_TO_HEAD')
    expect(mike.tiebreakNote).toMatch(/1-0/)
  })
})

describe('the equal-meetings precondition', () => {
  it('falls through to points for when one pair has met twice and another once', () => {
    // Teams 1, 2 and 3 all finish 2-2. Teams 1 and 2 met twice, the other
    // pairs once, so the mini round-robin is built on unequal games and ESPN
    // does not use it. Team 3 has the fewest head-to-head wins AND the most
    // points, so the two rules disagree and the assertion is meaningful.
    const games = [
      game(1, 1, 2, 120, 100), // 1 beats 2
      game(2, 2, 1, 120, 100), // 2 beats 1
      game(3, 1, 3, 120, 100), // 1 beats 3
      game(4, 2, 3, 120, 100), // 2 beats 3
      game(5, 3, 4, 400, 100), // 3 wins big outside the group
      game(6, 3, 4, 400, 100),
      game(7, 1, 4, 100, 120), game(8, 2, 4, 100, 120),
    ]
    const rows = computeStandings(games, teams, 8).filter((r) => r.seasonTeamId !== 4)
    expect(rows[0].seasonTeamId).toBe(3)
    expect(rows[0].tiebreakKind).toBe('POINTS_FOR')
  })

  it('credits points for, not head-to-head, when an even round-robin settles nothing', () => {
    // 1 and 2 split their two meetings, so head-to-head is available and
    // decides nothing. The note must say what actually placed them.
    const games = [
      game(1, 1, 2, 120, 100),
      game(2, 2, 1, 120, 100),
      game(3, 1, 3, 200, 100),
      game(4, 2, 3, 150, 100),
    ]
    const rows = computeStandings(games, teams, 4)
    const top = rows.find((r) => r.seasonTeamId === 1)!
    expect(rows.findIndex((r) => r.seasonTeamId === 1))
      .toBeLessThan(rows.findIndex((r) => r.seasonTeamId === 2))
    expect(top.tiebreakKind).toBe('POINTS_FOR')
  })
})
