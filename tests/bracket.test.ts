/**
 * Bracket construction tests (§21.8). Nothing here may hardcode six teams —
 * the spec is explicit that playoff team count is configuration (§21.3).
 */
import { describe, it, expect } from 'vitest'
import {
  buildBracket, resolveBracket, describePlayoffWeek,
  type Seed, type PlayedGame,
} from '@/lib/playoffs/bracket'

const seeds = (n: number): Seed[] =>
  Array.from({ length: n }, (_, i) => ({ seed: i + 1, seasonTeamId: 100 + i }))

describe('buildBracket — this league (6 teams, week 14)', () => {
  const rounds = buildBracket(seeds(6), 6, 14)

  it('produces three rounds ending in a championship', () => {
    expect(rounds).toHaveLength(3)
    expect(rounds.map((r) => r.name)).toEqual(['Quarterfinals', 'Semifinals', 'Championship'])
  })

  it('gives the top two seeds a bye', () => {
    expect(rounds[0].byes.map((b) => b.seed)).toEqual([1, 2])
    expect(rounds[1].byes).toHaveLength(0)
  })

  it('pairs 3v6 and 4v5 in the opening round', () => {
    expect(rounds[0].games.map((g) => g.label)).toEqual(['3 vs 6', '4 vs 5'])
  })

  it('runs consecutive weeks from the given start', () => {
    expect(rounds.map((r) => r.week)).toEqual([14, 15, 16])
  })

  it('describes unknown participants instead of leaving them blank', () => {
    const semis = rounds[1].games
    const placeholders = semis.flatMap((g) =>
      [g.home, g.away].filter((s) => s.seasonTeamId === null).map((s) => s.placeholder),
    )
    expect(placeholders.every((p) => typeof p === 'string' && p.length > 0)).toBe(true)
  })

  it('seats both bye teams in the semifinals', () => {
    const seated = rounds[1].games
      .flatMap((g) => [g.home, g.away])
      .filter((s) => s.seed !== null)
      .map((s) => s.seed)
    expect(seated.sort()).toEqual([1, 2])
  })

  it('narrows to a single championship game', () => {
    expect(rounds[2].games).toHaveLength(1)
  })
})

describe('buildBracket — other configurations', () => {
  it('handles a power-of-two field with no byes', () => {
    const rounds = buildBracket(seeds(4), 4, 14)
    expect(rounds).toHaveLength(2)
    expect(rounds[0].byes).toHaveLength(0)
    expect(rounds[0].games.map((g) => g.label)).toEqual(['1 vs 4', '2 vs 3'])
  })

  it('handles eight teams', () => {
    const rounds = buildBracket(seeds(8), 8, 14)
    expect(rounds).toHaveLength(3)
    expect(rounds[0].games).toHaveLength(4)
    expect(rounds[0].games.map((g) => g.label)).toEqual(['1 vs 8', '2 vs 7', '3 vs 6', '4 vs 5'])
  })

  it('gives four byes to a five-team field', () => {
    // 5 teams pad to 8, so seeds 1-3 rest and 4 plays 5.
    const rounds = buildBracket(seeds(5), 5, 14)
    expect(rounds[0].byes.map((b) => b.seed)).toEqual([1, 2, 3])
    expect(rounds[0].games.map((g) => g.label)).toEqual(['4 vs 5'])
  })

  it('ignores seeds beyond the playoff field', () => {
    const rounds = buildBracket(seeds(12), 6, 14)
    const ids = rounds[0].games.flatMap((g) => [g.home.seed, g.away.seed])
    expect(Math.max(...(ids.filter(Boolean) as number[]))).toBeLessThanOrEqual(6)
  })

  it('returns nothing when there are no seeds', () => {
    expect(buildBracket([], 6, 14)).toEqual([])
  })
})

describe('buildBracket — rounds that span more than one week', () => {
  // This league's real shape: ESPN reports playoffMatchupPeriodLengthByRound
  // as { 1: 1, 2: 1, 3: 2 } — the championship runs weeks 16 and 17.
  const rounds = buildBracket(seeds(6), 6, 14, { 1: 1, 2: 1, 3: 2 })

  it('starts each round after the previous one has had all its weeks', () => {
    expect(rounds.map((r) => r.week)).toEqual([14, 15, 16])
  })

  it('reports the last week of a multi-week round', () => {
    expect(rounds.map((r) => r.weekEnd)).toEqual([14, 15, 17])
  })

  it('pushes later rounds back when an early round is long', () => {
    const long = buildBracket(seeds(6), 6, 14, { 1: 2 })
    expect(long.map((r) => r.week)).toEqual([14, 16, 17])
    expect(long[0].weekEnd).toBe(15)
  })

  it('carries the span onto the games, not just the round', () => {
    const final = rounds[2].games[0]
    expect([final.week, final.weekEnd]).toEqual([16, 17])
  })

  it('treats a missing, zero or absent round length as one week', () => {
    expect(buildBracket(seeds(6), 6, 14, {}).map((r) => r.week)).toEqual([14, 15, 16])
    expect(buildBracket(seeds(6), 6, 14, { 1: 0 }).map((r) => r.week)).toEqual([14, 15, 16])
  })

  it('accepts the string keys ESPN actually sends in JSON', () => {
    const fromJson = buildBracket(seeds(6), 6, 14, { '1': 1, '2': 1, '3': 2 })
    expect(fromJson.map((r) => r.weekEnd)).toEqual([14, 15, 17])
  })
})

/* ============================================================
   Resolution, and what a playoff week actually contains
   ============================================================ */

/**
 * The real 2026 postseason, as ESPN had already scheduled it on 2026-12-08.
 *
 * Seeds, team ids and the week 14 pairings are not invented — they are the
 * rows in `matchups` and `espn_team_standings`. Results below are hypothetical
 * and labeled as such; the shape is the part worth pinning, because it is the
 * shape that caught the problem: SEVEN rows on the board, of which only TWO
 * are quarterfinals, and `matchups.is_playoff` is true for all seven.
 */
const FIELD: Seed[] = [
  { seed: 1, seasonTeamId: 3 },   // Chenell
  { seed: 2, seasonTeamId: 1 },   // James
  { seed: 3, seasonTeamId: 8 },   // Jesse
  { seed: 4, seasonTeamId: 4 },   // Jay
  { seed: 5, seasonTeamId: 10 },  // Evan
  { seed: 6, seasonTeamId: 2 },   // Colin
]
/** Seeds 7-12, who play a consolation ladder in the same weeks. */
const OUTSIDE: Seed[] = [
  { seed: 7, seasonTeamId: 9 }, { seed: 8, seasonTeamId: 12 },
  { seed: 9, seasonTeamId: 7 }, { seed: 10, seasonTeamId: 6 },
  { seed: 11, seasonTeamId: 11 }, { seed: 12, seasonTeamId: 5 },
]
const SHAPE = {
  regularSeasonWeeks: 13,
  playoffTeamCount: 6,
  playoffRoundLengths: { '1': 1, '2': 1, '3': 2 },
}

const game = (
  week: number, home: number | null, away: number | null,
  homeScore = 0, awayScore = 0, status = 'SCHEDULED',
): PlayedGame => ({ week, homeTeamId: home, awayTeamId: away, homeScore, awayScore, status })

/** Week 14 exactly as ESPN scheduled it. A bye is a row with one side. */
const WEEK_14 = (): PlayedGame[] => [
  game(14, 3, null),          // 1 seed rests
  game(14, 1, null),          // 2 seed rests
  game(14, 8, 2),             // 3 vs 6 — quarterfinal
  game(14, 4, 10),            // 4 vs 5 — quarterfinal
  game(14, 9, 12),            // 7 vs 8 — consolation
  game(14, 7, 6),             // 9 vs 10 — consolation
  game(14, 11, 5),            // 11 vs 12 — consolation
]

describe('describePlayoffWeek — the quarterfinal week', () => {
  const state = describePlayoffWeek(14, SHAPE, FIELD, WEEK_14(), WEEK_14())!

  it('knows which round it is', () => {
    expect(state.round.name).toBe('Quarterfinals')
  })

  it('finds exactly two bracket games among seven rows', () => {
    expect(state.games.filter((g) => g.kind === 'BRACKET')).toHaveLength(2)
  })

  it('does not mistake a consolation game for a playoff game', () => {
    // Every row carries is_playoff = true, because ESPN tiers the consolation
    // ladder too. Reading that column alone reports a toilet bowl as a
    // quarterfinal, which is the mistake this function exists to prevent.
    const consolation = state.games.filter((g) => g.kind === 'CONSOLATION')
    expect(consolation).toHaveLength(3)
    expect(consolation.map((g) => [g.homeTeamId, g.awayTeamId]))
      .toEqual([[9, 12], [7, 6], [11, 5]])
  })

  it('reads a one-sided row as a bye rather than a blowout', () => {
    const byes = state.games.filter((g) => g.kind === 'BYE')
    expect(byes.map((b) => b.homeTeamId)).toEqual([3, 1])
    expect(byes.every((b) => b.inBracket)).toBe(true)
  })

  it('labels bracket games by seed pairing', () => {
    expect(state.games.filter((g) => g.kind === 'BRACKET').map((g) => g.label))
      .toEqual(['3 vs 6', '4 vs 5'])
  })

  it('says what each bracket winner plays for, naming the right bye', () => {
    const byLabel = new Map(
      state.games.filter((g) => g.kind === 'BRACKET').map((g) => [g.label, g.atStake]),
    )
    // Fixed bracket, no reseed: the 4/5 winner gets the 1 seed, the 3/6 winner
    // gets the 2 seed. Swapping these is the classic reseeding bug.
    expect(byLabel.get('4 vs 5')).toContain('1st seed')
    expect(byLabel.get('3 vs 6')).toContain('2nd seed')
    expect(byLabel.get('4 vs 5')).toContain('Semifinals')
  })

  it('counts all six of the field as alive and nobody as knocked out', () => {
    expect(state.aliveTeamIds.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 8, 10])
    expect(state.knockedOutTeamIds).toEqual([])
  })

  it('separates the six who were never in the field', () => {
    expect(state.consolationTeamIds.sort((a, b) => a - b)).toEqual([5, 6, 7, 9, 11, 12])
  })
})

describe('describePlayoffWeek — the semifinal week, once round one is in', () => {
  // Hypothetical results: the 6 seed upsets the 3, and the 4 holds off the 5.
  const played = [
    ...WEEK_14().filter((g) => !(g.homeTeamId === 8 || g.homeTeamId === 4)),
    game(14, 8, 2, 101.5, 118.2, 'FINAL'),
    game(14, 4, 10, 130.0, 121.4, 'FINAL'),
  ]
  const week15 = [game(15, 3, 4), game(15, 1, 2)]
  const state = describePlayoffWeek(15, SHAPE, FIELD, played, week15)!

  it('advances the winners into the semifinals', () => {
    expect(state.games.filter((g) => g.kind === 'BRACKET')).toHaveLength(2)
    expect(state.games.map((g) => g.label)).toEqual(['1 vs 4', '2 vs 6'])
  })

  it('reports the losers as knocked out, not as consolation teams', () => {
    expect(state.knockedOutTeamIds.sort((a, b) => a - b)).toEqual([8, 10])
    expect(state.consolationTeamIds).toEqual([])
  })

  it('says a semifinal is played for a place in the final, not for the title', () => {
    // Only the last round is played for the title. A semifinal is played for a
    // seat, and naming the seat is the whole stake.
    expect(state.games.map((g) => g.atStake)).toEqual([
      'a place in the Championship against whoever survives 2 vs 6',
      'a place in the Championship against whoever survives 1 vs 4',
    ])
  })

  it('plays the championship itself for the title', () => {
    const final = describePlayoffWeek(16, SHAPE, FIELD, [
      ...played,
      game(15, 3, 4, 140.0, 99.9, 'FINAL'),
      game(15, 1, 2, 110.0, 122.0, 'FINAL'),
    ], [game(16, 3, 2)])!
    expect(final.games[0].kind).toBe('BRACKET')
    expect(final.games[0].atStake).toBe('the title')
  })
})

describe('resolveBracket', () => {
  const build = () => buildBracket(FIELD, 6, 14, SHAPE.playoffRoundLengths)

  it('leaves an unplayed bracket exactly as it was', () => {
    const resolved = resolveBracket(build(), [])
    expect(resolved[1].games.map((g) => g.label)).toEqual(['TBD', 'TBD'])
    expect(resolved[0].games.every((g) => g.winnerSeasonTeamId === null)).toBe(true)
  })

  it('does not advance anybody from a game still in progress', () => {
    const resolved = resolveBracket(build(), [game(14, 8, 2, 90.1, 40.0, 'IN_PROGRESS')])
    const [g] = resolved[0].games
    expect(g.homeScore).toBe(90.1)
    expect(g.status).toBe('IN_PROGRESS')
    expect(g.winnerSeasonTeamId).toBeNull()
  })

  it('declares no winner when a final game is tied', () => {
    const resolved = resolveBracket(build(), [game(14, 8, 2, 100, 100, 'FINAL')])
    expect(resolved[0].games[0].winnerSeasonTeamId).toBeNull()
  })

  it('carries a winner through two rounds to the championship', () => {
    const resolved = resolveBracket(build(), [
      game(14, 8, 2, 101.5, 118.2, 'FINAL'),   // 6 beats 3
      game(14, 4, 10, 130.0, 121.4, 'FINAL'),  // 4 beats 5
      game(15, 3, 4, 140.0, 99.9, 'FINAL'),    // 1 beats 4
      game(15, 1, 2, 110.0, 122.0, 'FINAL'),   // 6 beats 2
    ])
    const final = resolved[2].games[0]
    expect(final.label).toBe('1 vs 6')
    expect([final.home.seasonTeamId, final.away.seasonTeamId]).toEqual([3, 2])
  })

  it('ignores a consolation game between two teams the bracket never pairs', () => {
    const resolved = resolveBracket(build(), [game(14, 9, 12, 150, 80, 'FINAL')])
    expect(resolved[0].games.every((g) => g.status === null)).toBe(true)
  })
})

describe('resolveBracket — a round that spans two weeks', () => {
  const reachFinal = [
    game(14, 8, 2, 101.5, 118.2, 'FINAL'),
    game(14, 4, 10, 130.0, 121.4, 'FINAL'),
    game(15, 3, 4, 140.0, 99.9, 'FINAL'),
    game(15, 1, 2, 110.0, 122.0, 'FINAL'),
  ]
  const build = () => buildBracket(FIELD, 6, 14, SHAPE.playoffRoundLengths)

  it('adds both weeks together, whichever side was home', () => {
    const resolved = resolveBracket(build(), [
      ...reachFinal,
      game(16, 3, 2, 100.0, 90.0, 'FINAL'),
      game(17, 2, 3, 95.0, 80.0, 'FINAL'),   // sides swapped in week two
    ])
    const final = resolved[2].games[0]
    expect(final.homeScore).toBe(180.0)  // team 3: 100 + 80
    expect(final.awayScore).toBe(185.0)  // team 2:  90 + 95
    expect(final.winnerSeasonTeamId).toBe(2)
  })

  it('crowns nobody after week one of a two-week final', () => {
    // The single most available mistake in a playoff recap: a 40-point lead
    // after week 16 is not a championship, and calling it one is wrong by
    // Sunday in the most embarrassing way there is.
    const resolved = resolveBracket(build(), [
      ...reachFinal,
      game(16, 3, 2, 140.0, 100.0, 'FINAL'),
      game(17, 3, 2, 0, 0, 'SCHEDULED'),
    ])
    const final = resolved[2].games[0]
    expect(final.homeScore).toBe(140.0)
    expect(final.status).not.toBe('FINAL')
    expect(final.winnerSeasonTeamId).toBeNull()
  })

  it('handles ESPN reporting the whole round as one row', () => {
    const resolved = resolveBracket(build(), [
      ...reachFinal,
      game(16, 3, 2, 210.0, 190.0, 'FINAL'),
    ])
    expect(resolved[2].games[0].winnerSeasonTeamId).toBe(3)
  })
})

describe('empty seats describe themselves', () => {
  const build = () => buildBracket(FIELD, 6, 14, SHAPE.playoffRoundLengths)

  it('names the round when the pairing is not known yet', () => {
    // The bracket page shows this for most of December. "Winner TBD" twice in
    // a championship box tells a reader nothing at all.
    const final = build()[2].games[0]
    expect([final.home.placeholder, final.away.placeholder])
      .toEqual(['Winner, Semifinals', 'Winner, Semifinals'])
  })

  it('names the pairing once the earlier round has participants', () => {
    const resolved = resolveBracket(build(), [
      game(14, 8, 2, 101.5, 118.2, 'FINAL'),
      game(14, 4, 10, 130.0, 121.4, 'FINAL'),
    ])
    expect(resolved[2].games[0].home.placeholder).toBe('Winner 1 vs 4')
    expect(resolved[2].games[0].away.placeholder).toBe('Winner 2 vs 6')
  })
})

describe('describePlayoffWeek — guards', () => {
  it('returns nothing for a week that is not a playoff week', () => {
    expect(describePlayoffWeek(13, SHAPE, FIELD, [], [])).toBeNull()
    expect(describePlayoffWeek(18, SHAPE, FIELD, [], [])).toBeNull()
  })

  it('treats a rest week for a team outside the field as a consolation bye', () => {
    const odd = { ...SHAPE, playoffTeamCount: 4 }
    const state = describePlayoffWeek(14, odd, FIELD.slice(0, 4), [], [game(14, 9, null)])!
    const [bye] = state.games
    expect(bye.kind).toBe('BYE')
    expect(bye.inBracket).toBe(false)
  })

  it('does not care what order the week rows arrive in', () => {
    const shuffled = [...WEEK_14()].reverse()
    const state = describePlayoffWeek(14, SHAPE, FIELD, shuffled, shuffled)!
    expect(state.games.filter((g) => g.kind === 'BRACKET')).toHaveLength(2)
    expect(state.games.filter((g) => g.kind === 'BYE')).toHaveLength(2)
  })

  it('never reads a seed outside the field as part of the bracket', () => {
    const state = describePlayoffWeek(14, SHAPE, [...FIELD, ...OUTSIDE], WEEK_14(), WEEK_14())!
    expect(state.aliveTeamIds).toHaveLength(6)
  })
})
