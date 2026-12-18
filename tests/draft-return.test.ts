import { describe, it, expect } from 'vitest'
import {
  draftReturn, pickExtremes, type ReturnPick, type RosterWeek,
} from '@/lib/draft/return'

const pick = (over: Partial<ReturnPick> = {}): ReturnPick => ({
  manager: 'Alice',
  seasonTeamId: 1,
  playerId: 100,
  playerName: 'A Player',
  position: 'RB',
  overallPick: 1,
  round: 1,
  adp: null,
  ...over,
})

const week = (over: Partial<RosterWeek> = {}): RosterWeek => ({
  playerId: 100,
  seasonTeamId: 1,
  week: 1,
  points: 10,
  started: true,
  ...over,
})

describe('draftReturn', () => {
  it('credits points a pick scored in the drafting lineup', () => {
    const [row] = draftReturn({
      picks: [pick()],
      rosterWeeks: [week({ week: 1, points: 10 }), week({ week: 2, points: 20 })],
      weeks: 2,
    })
    expect(row.startedPoints).toBe(30)
    expect(row.weeksHeld).toBe(2)
    expect(row.weeksPossible).toBe(2)
  })

  it('does NOT credit points a pick scored after being dropped', () => {
    // ⚠️ THE ROSTER-WEEK TRAP. Alice drafted him, kept him one week, dropped
    // him, and Bob rode him for 200. Joining on player alone would hand Alice
    // the best draft in the league for a player she gave away in September.
    const rows = draftReturn({
      picks: [pick({ manager: 'Alice', seasonTeamId: 1 })],
      rosterWeeks: [
        week({ week: 1, seasonTeamId: 1, points: 4 }),
        week({ week: 2, seasonTeamId: 2, points: 100 }),
        week({ week: 3, seasonTeamId: 2, points: 100 }),
      ],
      weeks: 3,
    })
    expect(rows).toHaveLength(1)
    expect(rows[0].startedPoints).toBe(4)
    expect(rows[0].exportedPoints).toBe(200)
    expect(rows[0].weeksHeld).toBe(1)
  })

  it('does not count points left on the drafting manager\'s own bench', () => {
    const [row] = draftReturn({
      picks: [pick()],
      rosterWeeks: [
        week({ week: 1, points: 30, started: false }),
        week({ week: 2, points: 10, started: true }),
      ],
      weeks: 2,
    })
    expect(row.startedPoints).toBe(10)
    expect(row.rosteredPoints).toBe(40)
    // Capital he owned and did not use is not export — nobody else got it.
    expect(row.exportedPoints).toBe(0)
  })

  it('counts ADP slots as REACH, not as value', () => {
    // ⚠️ A high ADP is a LATE pick. Taking a player whose ADP is 30 at pick 10
    // is taking him twenty slots EARLY — a reach. Taking one whose ADP is 5 at
    // pick 20 is the bargain. The sign was documented backward once and would
    // have crowned the league's biggest reacher as its sharpest shopper.
    const [row] = draftReturn({
      picks: [
        pick({ overallPick: 10, adp: 30 }),               // +20, reached
        pick({ overallPick: 20, adp: 5, playerId: 101 }),  // −15, a bargain
      ],
      rosterWeeks: [],
      weeks: 1,
    })
    expect(row.perPick.find((p) => p.pick.overallPick === 10)!.adpSlots).toBe(20)
    expect(row.perPick.find((p) => p.pick.overallPick === 20)!.adpSlots).toBe(-15)
    expect(row.adpSlots).toBe(5)
  })

  it('ignores a pick with no ADP rather than scoring it zero', () => {
    const [row] = draftReturn({
      picks: [pick({ overallPick: 10, adp: 30 }), pick({ overallPick: 20, adp: null, playerId: 101 })],
      rosterWeeks: [],
      weeks: 1,
    })
    expect(row.adpSlots).toBe(20)
    expect(row.perPick.find((p) => p.pick.overallPick === 20)!.adpSlots).toBeNull()
  })

  it('survives a pick that never joined to a player row', () => {
    // An unmatched player id is a data problem, not a reason to throw mid-build.
    const [row] = draftReturn({
      picks: [pick({ playerId: null })],
      rosterWeeks: [week()],
      weeks: 1,
    })
    expect(row.startedPoints).toBe(0)
    expect(row.weeksHeld).toBe(0)
  })

  it('groups by manager and ranks the best return first', () => {
    const rows = draftReturn({
      picks: [
        pick({ manager: 'Alice', seasonTeamId: 1, playerId: 100 }),
        pick({ manager: 'Bob', seasonTeamId: 2, playerId: 200, overallPick: 2 }),
      ],
      rosterWeeks: [
        week({ playerId: 100, seasonTeamId: 1, points: 50 }),
        week({ playerId: 200, seasonTeamId: 2, points: 90 }),
      ],
      weeks: 1,
    })
    expect(rows.map((r) => r.manager)).toEqual(['Bob', 'Alice'])
  })

  it('orders a manager\'s own picks by what they returned', () => {
    const [row] = draftReturn({
      picks: [
        pick({ playerId: 100, overallPick: 1, playerName: 'Early' }),
        pick({ playerId: 101, overallPick: 50, playerName: 'Late' }),
      ],
      rosterWeeks: [
        week({ playerId: 100, points: 10 }),
        week({ playerId: 101, points: 90 }),
      ],
      weeks: 1,
    })
    expect(row.perPick[0].pick.playerName).toBe('Late')
  })

  it('counts a player twice-rostered by his drafter across both spells', () => {
    const [row] = draftReturn({
      picks: [pick()],
      rosterWeeks: [
        week({ week: 1, points: 10 }),
        week({ week: 2, seasonTeamId: 2, points: 10 }),
        week({ week: 3, points: 10 }),
      ],
      weeks: 3,
    })
    expect(row.startedPoints).toBe(20)
    expect(row.weeksHeld).toBe(2)
    expect(row.exportedPoints).toBe(10)
  })

  it('returns nothing for an empty draft', () => {
    expect(draftReturn({ picks: [], rosterWeeks: [], weeks: 13 })).toEqual([])
  })
})

describe('pickExtremes', () => {
  const league = () => draftReturn({
    picks: [
      pick({ manager: 'Alice', seasonTeamId: 1, playerId: 1, overallPick: 1, playerName: 'Blue Chip' }),
      pick({ manager: 'Alice', seasonTeamId: 1, playerId: 2, overallPick: 24, playerName: 'The Steal' }),
      pick({ manager: 'Bob', seasonTeamId: 2, playerId: 3, overallPick: 2, playerName: 'The Bust' }),
      pick({ manager: 'Bob', seasonTeamId: 2, playerId: 4, overallPick: 23, playerName: 'A Kicker' }),
    ],
    rosterWeeks: [
      week({ playerId: 1, seasonTeamId: 1, points: 180 }),
      week({ playerId: 2, seasonTeamId: 1, points: 210 }),
      week({ playerId: 3, seasonTeamId: 2, points: 12 }),
      week({ playerId: 4, seasonTeamId: 2, points: 40 }),
    ],
    weeks: 1,
  })

  it('finds a steal late rather than crowning the first overall pick', () => {
    const { steals } = pickExtremes(league(), { limit: 2 })
    // Both scored well; only one of them was supposed to.
    expect(steals[0].pick.playerName).toBe('The Steal')
    expect(steals.map((s) => s.pick.playerName)).not.toContain('Blue Chip')
  })

  it('finds a bust early rather than listing late-round nobodies', () => {
    // A round-15 kicker returning nothing is a round-15 kicker, not a bust.
    const { busts } = pickExtremes(league(), { limit: 1 })
    expect(busts[0].pick.playerName).toBe('The Bust')
  })

  it('excludes a pick dropped before he could say anything', () => {
    const returns = draftReturn({
      picks: [pick({ playerId: 1, overallPick: 30 })],
      rosterWeeks: [],
      weeks: 13,
    })
    expect(pickExtremes(returns, { minWeeks: 2 }).steals).toEqual([])
  })
})
