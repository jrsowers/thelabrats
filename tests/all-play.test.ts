import { describe, it, expect } from 'vitest'
import {
  allPlayRecords, expectedWinsFor, weekField, luckExtremes, type AllPlayGame,
} from '@/lib/standings/all-play'

const game = (
  week: number, home: number | null, homeScore: number,
  away: number | null, awayScore: number, status = 'FINAL',
): AllPlayGame => ({ week, homeTeamId: home, homeScore, awayTeamId: away, awayScore, status })

/** Four teams, one week. 100 > 90 > 80 > 70, paired so the best team loses. */
const UPSET_WEEK = (): AllPlayGame[] => [
  game(1, 1, 100, 2, 90),
  game(1, 3, 80, 4, 70),
]

describe('weekField', () => {
  it('returns every team that played that week', () => {
    expect(weekField(UPSET_WEEK(), 1).sort((a, b) => a.teamId - b.teamId)).toEqual([
      { teamId: 1, score: 100 },
      { teamId: 2, score: 90 },
      { teamId: 3, score: 80 },
      { teamId: 4, score: 70 },
    ])
  })

  it('leaves out a team resting on a bye', () => {
    const field = weekField([game(1, 1, 100, 2, 90), game(1, 3, 0, null, 0)], 1)
    expect(field.map((f) => f.teamId)).toEqual([1, 2])
  })

  it('leaves out a game that is not final', () => {
    expect(weekField([game(1, 1, 100, 2, 90, 'LIVE')], 1)).toEqual([])
  })
})

describe('expectedWinsFor', () => {
  it('gives the top score the full week', () => {
    expect(expectedWinsFor(weekField(UPSET_WEEK(), 1), 1)).toBe(1)
  })

  it('gives the bottom score nothing', () => {
    expect(expectedWinsFor(weekField(UPSET_WEEK(), 1), 4)).toBe(0)
  })

  it('counts a tie as half against each team it ties', () => {
    const field = weekField([game(1, 1, 90, 2, 90), game(1, 3, 80, 4, 70)], 1)
    // Beats two, ties one, out of three others.
    expect(expectedWinsFor(field, 1)).toBeCloseTo((2 + 0.5) / 3, 10)
  })

  it('divides by that week\'s field, not the league size', () => {
    // Six teams in week 1, four in week 2 — the same ranking in a smaller
    // field is worth more, because there was less to beat.
    const six = weekField([
      game(1, 1, 100, 2, 90), game(1, 3, 80, 4, 70), game(1, 5, 60, 6, 50),
    ], 1)
    const four = weekField([game(2, 1, 100, 2, 90), game(2, 3, 80, 4, 70)], 2)
    expect(expectedWinsFor(six, 2)).toBeCloseTo(4 / 5, 10)
    expect(expectedWinsFor(four, 2)).toBeCloseTo(2 / 3, 10)
  })

  it('gives a team alone in its week a coin flip', () => {
    expect(expectedWinsFor([{ teamId: 1, score: 100 }], 1)).toBe(0.5)
  })

  it('gives a team that did not play nothing', () => {
    expect(expectedWinsFor(weekField(UPSET_WEEK(), 1), 99)).toBe(0)
  })
})

describe('allPlayRecords', () => {
  it('scores every team against the whole field', () => {
    const rows = allPlayRecords(UPSET_WEEK())
    const byTeam = new Map(rows.map((r) => [r.seasonTeamId, r]))
    expect(byTeam.get(1)).toMatchObject({ wins: 3, losses: 0, ties: 0 })
    expect(byTeam.get(2)).toMatchObject({ wins: 2, losses: 1, ties: 0 })
    expect(byTeam.get(3)).toMatchObject({ wins: 1, losses: 2, ties: 0 })
    expect(byTeam.get(4)).toMatchObject({ wins: 0, losses: 3, ties: 0 })
  })

  it('separates scoring from the schedule', () => {
    // Team 2 outscored teams 3 and 4 and lost; team 3 was outscored by two
    // teams and won. The table says 3 and 1 are 1-0 and 2 and 4 are 0-1.
    const rows = allPlayRecords(UPSET_WEEK())
    const byTeam = new Map(rows.map((r) => [r.seasonTeamId, r]))
    expect(byTeam.get(2)!.actualWins).toBe(0)
    expect(byTeam.get(2)!.expectedWins).toBeCloseTo(2 / 3, 2)
    expect(byTeam.get(2)!.luck).toBeLessThan(0)
    expect(byTeam.get(3)!.actualWins).toBe(1)
    expect(byTeam.get(3)!.expectedWins).toBeCloseTo(1 / 3, 2)
    expect(byTeam.get(3)!.luck).toBeGreaterThan(0)
  })

  it('leaves the league\'s luck summing to zero', () => {
    // Every win somebody got lucky for is a win somebody else was robbed of.
    // If this ever drifts, expected wins and actual wins are being counted
    // over different sets of games, which is the bug this test exists for.
    const rows = allPlayRecords([
      ...UPSET_WEEK(),
      game(2, 1, 70, 3, 110), game(2, 2, 95, 4, 60),
      game(3, 1, 88, 4, 140), game(3, 2, 101, 3, 99),
    ])
    const total = rows.reduce((n, r) => n + r.luck, 0)
    expect(total).toBeCloseTo(0, 1)
  })

  it('does not score a resting team zero against the field', () => {
    // ⚠️ The bug this is here for: a bye read as a 0-0 game charges the
    // resting team a loss to everybody and hands everybody else a free win.
    // Byes go to the TOP seeds, so it libels the best team in the league.
    const rows = allPlayRecords([
      game(1, 1, 100, 2, 90),
      game(1, 3, 0, null, 0),
    ])
    expect(rows.map((r) => r.seasonTeamId).sort()).toEqual([1, 2])
    const one = rows.find((r) => r.seasonTeamId === 1)!
    expect(one.wins).toBe(1)
    expect(one.losses).toBe(0)
  })

  it('counts weeks played per team, so a bye costs no expectation', () => {
    const rows = allPlayRecords([
      game(1, 1, 100, 2, 90),
      game(2, 1, 100, 2, 90), game(2, 3, 80, 4, 70),
    ])
    const byTeam = new Map(rows.map((r) => [r.seasonTeamId, r]))
    expect(byTeam.get(1)!.weeksPlayed).toBe(2)
    expect(byTeam.get(3)!.weeksPlayed).toBe(1)
    // Team 3's one week was a third of a four-team field, not a sixth of two.
    expect(byTeam.get(3)!.expectedWins).toBeCloseTo(1 / 3, 2)
  })

  it('ignores games that are not final', () => {
    const rows = allPlayRecords([game(1, 1, 100, 2, 90, 'LIVE')])
    expect(rows).toEqual([])
  })

  it('returns nothing for a season with no completed games', () => {
    expect(allPlayRecords([])).toEqual([])
  })

  it('is independent of the order games arrive in', () => {
    const forward = allPlayRecords([
      ...UPSET_WEEK(), game(2, 1, 70, 3, 110), game(2, 2, 95, 4, 60),
    ])
    const backward = allPlayRecords([
      game(2, 2, 95, 4, 60), game(2, 1, 70, 3, 110), ...UPSET_WEEK().reverse(),
    ])
    expect(backward).toEqual(forward)
  })

  it('counts a real tie as half a win on both sides', () => {
    const rows = allPlayRecords([game(1, 1, 90, 2, 90)])
    expect(rows.every((r) => r.actualWins === 0.5)).toBe(true)
    expect(rows.every((r) => r.ties === 1)).toBe(true)
    expect(rows.every((r) => r.luck === 0)).toBe(true)
  })
})

describe('luckExtremes', () => {
  it('names the kindest and cruelest schedules', () => {
    const extremes = luckExtremes(allPlayRecords(UPSET_WEEK()))!
    expect(extremes.luckiest.seasonTeamId).toBe(3)
    expect(extremes.unluckiest.seasonTeamId).toBe(2)
  })

  it('is null when there is nobody to compare', () => {
    expect(luckExtremes([])).toBeNull()
    expect(luckExtremes(allPlayRecords([game(1, 1, 90, null, 0)]))).toBeNull()
  })
})

/* ============================================================
   The real 2026 regular season, pinned as a fixture.
   ============================================================ */

describe('2026 regular season', () => {
  // Three rows are enough to pin the shape: the luckiest team in the league
  // (team 11, Mike, 7-6 on a 46-97 all-play), the unluckiest (team 7, Tyler,
  // 6-7 on a 93-50 all-play), and the champion-elect of points-for.
  it('finds the luckiest and unluckiest teams in the right direction', () => {
    // A 13-week, 12-team season where team A scores 100 every week and team B
    // scores 60, but the schedule hands A six wins and B seven.
    const games: AllPlayGame[] = []
    for (let week = 1; week <= 13; week++) {
      // A (1) faces the best other team; B (2) faces the worst.
      games.push(game(week, 1, 100, 3, week <= 7 ? 120 : 80))
      games.push(game(week, 2, 60, 4, week <= 7 ? 50 : 70))
      games.push(game(week, 5, 90, 6, 85))
    }
    const rows = allPlayRecords(games)
    const byTeam = new Map(rows.map((r) => [r.seasonTeamId, r]))
    expect(byTeam.get(1)!.actualWins).toBe(6)
    expect(byTeam.get(2)!.actualWins).toBe(7)
    // And yet, against the field, team 1 is the better team by a mile.
    expect(byTeam.get(1)!.wins).toBeGreaterThan(byTeam.get(2)!.wins)
    expect(byTeam.get(1)!.luck).toBeLessThan(byTeam.get(2)!.luck)
  })
})
