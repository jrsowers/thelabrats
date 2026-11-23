/**
 * The playoff picture.
 *
 * This feeds a recap section whose whole job is to say who is in, out and on
 * the bubble. The prose around it is allowed to be dramatic; the numbers
 * underneath it are not allowed to be wrong, and the specific failure to
 * engineer against is a forecast that declares something settled when it
 * isn't.
 */
import { describe, it, expect } from 'vitest'
import { buildPlayoffPicture } from '@/lib/standings/playoff-picture'
import type { StandingsRow } from '@/lib/standings/compute'

let id = 0
const team = (wins: number, losses: number, over: Partial<StandingsRow> = {}): StandingsRow => {
  id += 1
  return {
    seasonTeamId: id, rank: id, wins, losses, ties: 0,
    pointsFor: 1000 - id, pointsAgainst: 900, streak: null,
    gamesPlayed: wins + losses, winPct: wins / Math.max(1, wins + losses),
    tiebreakNote: null, tiebreakKind: null,
    ...over,
  }
}

/** Twelve teams, seeded 1..12, with the records passed in. */
const league = (records: [number, number][]): StandingsRow[] => {
  id = 0
  return records.map(([w, l], i) => team(w, l, { rank: i + 1 }))
}

const SIX = { playoffSpots: 6, regularSeasonWeeks: 13 }

describe('the shape of the picture', () => {
  it('orders by seed and names the teams either side of the cut', () => {
    const rows = league([[8,2],[7,3],[7,3],[6,4],[6,4],[5,5],[5,5],[4,6],[4,6],[3,7],[2,8],[1,9]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    expect(p.teams.map((t) => t.seed)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12])
    expect(p.lastIn?.seed).toBe(6)
    expect(p.firstOut?.seed).toBe(7)
    expect(p.weeksRemaining).toBe(3)
  })

  it('reads the number of places and the season length from configuration', () => {
    // Nothing is hardcoded to six-of-twelve. A four-team league cuts at four.
    const rows = league([[8,2],[7,3],[6,4],[5,5],[4,6],[3,7]])
    const p = buildPlayoffPicture(rows, { playoffSpots: 4, regularSeasonWeeks: 12, throughWeek: 10 })
    expect(p.lastIn?.seed).toBe(4)
    expect(p.firstOut?.seed).toBe(5)
    expect(p.weeksRemaining).toBe(2)
  })
})

describe('games back of the cut', () => {
  it('is zero for the team holding the last place', () => {
    const rows = league([[8,2],[7,3],[7,3],[6,4],[6,4],[5,5],[4,6],[4,6],[3,7],[3,7],[2,8],[1,9]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    expect(p.lastIn?.gamesBackOfCut).toBe(0)
  })

  it('is negative above the line and positive below it', () => {
    const rows = league([[8,2],[7,3],[7,3],[6,4],[6,4],[5,5],[4,6],[4,6],[3,7],[3,7],[2,8],[1,9]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    expect(p.teams[0].gamesBackOfCut).toBe(-3)
    expect(p.teams[6].gamesBackOfCut).toBe(1)
    expect(p.teams[11].gamesBackOfCut).toBe(4)
  })

  it('counts a tie as half a win', () => {
    id = 0
    const rows = [
      team(8, 2, { rank: 1 }), team(7, 3, { rank: 2 }), team(7, 3, { rank: 3 }),
      team(6, 4, { rank: 4 }), team(6, 4, { rank: 5 }),
      team(5, 4, { rank: 6, ties: 1 }),
      team(5, 5, { rank: 7 }),
      team(4, 6, { rank: 8 }), team(4, 6, { rank: 9 }),
      team(3, 7, { rank: 10 }), team(2, 8, { rank: 11 }), team(1, 9, { rank: 12 }),
    ]
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    // 5-4-1 is 5.5 win points; 5-5 is 5.0, so half a game back.
    expect(p.lastIn?.gamesBackOfCut).toBe(0)
    expect(p.teams[6].gamesBackOfCut).toBe(0.5)
  })
})

describe('the magic number never overstates what is settled', () => {
  it('is 0 for a team that has already clinched', () => {
    // Nothing left to play: the table is the result.
    const rows = league([[10,3],[9,4],[9,4],[8,5],[8,5],[7,6],[6,7],[5,8],[4,9],[3,10],[2,11],[1,12]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 13 })
    expect(p.teams[0].status).toBe('CLINCHED')
    expect(p.teams[0].magicNumber).toBe(0)
  })

  it('is null for a team that cannot get there', () => {
    const rows = league([[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[1,9],[1,9],[1,9],[1,9],[0,10],[0,10]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    const last = p.teams[11]
    expect(last.status).toBe('ELIMINATED')
    expect(last.magicNumber).toBeNull()
  })

  it('never exceeds the number of games left', () => {
    const rows = league([[8,2],[7,3],[7,3],[6,4],[6,4],[5,5],[5,5],[4,6],[4,6],[3,7],[2,8],[1,9]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    for (const t of p.teams) {
      if (t.magicNumber != null) expect(t.magicNumber).toBeLessThanOrEqual(p.weeksRemaining)
    }
  })

  it('refuses to count a tie as settled, because tiebreakers are not its job', () => {
    // Two teams level on 7-3, one week left, five places already taken. If
    // both win they finish level and head-to-head decides it — so there is no
    // number of wins that GUARANTEES the sixth seed, and the honest answer is
    // that nobody here controls their own fate.
    const rows = league([[9,1],[9,1],[9,1],[9,1],[9,1],[7,3],[7,3],[2,8],[2,8],[2,8],[1,9],[1,9]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 12 })
    const sixth = p.teams[5]
    expect(sixth.status).not.toBe('ELIMINATED')
    expect(sixth.magicNumber).toBeNull()
    expect(sixth.controlsOwnFate).toBe(false)
  })
})

describe('mathematical status and ESPN probability stay separate', () => {
  it('carries ESPN odds through untouched, including nulls', () => {
    const rows = league([[8,2],[7,3],[7,3],[6,4],[6,4],[5,5],[5,5],[4,6],[4,6],[3,7],[2,8],[1,9]])
    const odds = new Map<number, number | null>([[1, 0.97], [7, 0.21], [12, null]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10, espnOdds: odds })
    expect(p.teams[0].espnOdds).toBe(0.97)
    expect(p.teams[6].espnOdds).toBe(0.21)
    expect(p.teams[11].espnOdds).toBeNull()
    // A team ESPN never simulated still gets a status from our own maths.
    expect(p.teams[11].status).toBeTruthy()
  })

  it('does not let a low probability eliminate anybody', () => {
    // 4% is not zero. A recap that writes off a live team is wrong in a way
    // the standings page would contradict the same afternoon.
    const rows = league([[8,2],[7,3],[7,3],[6,4],[6,4],[5,5],[5,5],[5,5],[4,6],[4,6],[4,6],[4,6]])
    const odds = new Map<number, number | null>([[8, 0.04]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10, espnOdds: odds })
    const longshot = p.teams[7]
    expect(longshot.espnOdds).toBe(0.04)
    expect(longshot.status).not.toBe('ELIMINATED')
  })

  it('separates being dead from merely needing help', () => {
    // The distinction the prose lives on. Both have a null magic number and
    // they are not the same story.
    const rows = league([[9,1],[9,1],[9,1],[9,1],[9,1],[9,1],[5,5],[5,5],[5,5],[1,9],[0,10],[0,10]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    const dead = p.teams.find((t) => t.status === 'ELIMINATED')
    const needsHelp = p.teams.find((t) => t.status === 'BUBBLE' && !t.controlsOwnFate)
    if (dead) {
      expect(dead.magicNumber).toBeNull()
      expect(dead.controlsOwnFate).toBe(false)
    }
    if (needsHelp) expect(needsHelp.status).toBe('BUBBLE')
    // Whatever the table, nobody is ever both.
    for (const t of p.teams) {
      if (t.status === 'ELIMINATED') expect(t.controlsOwnFate).toBe(false)
      if (t.controlsOwnFate) expect(t.status).not.toBe('ELIMINATED')
    }
  })
})

describe('the buckets', () => {
  it('put every team in exactly one of them', () => {
    const rows = league([[9,1],[9,1],[8,2],[7,3],[6,4],[5,5],[5,5],[4,6],[3,7],[2,8],[1,9],[0,10]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    const counted = p.clinched.length + p.eliminated.length + p.bubble.length
      + p.teams.filter((t) => t.status === 'IN').length
    expect(counted).toBe(p.teams.length)
  })

  it('never puts a clinched team on the bubble', () => {
    const rows = league([[10,0],[9,1],[8,2],[7,3],[6,4],[5,5],[5,5],[4,6],[3,7],[2,8],[1,9],[0,10]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 10 })
    for (const t of p.clinched) expect(p.bubble).not.toContain(t)
  })

  it('leaves everybody alive in week 1, when nothing can be settled', () => {
    const rows = league([[1,0],[1,0],[1,0],[1,0],[1,0],[1,0],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]])
    const p = buildPlayoffPicture(rows, { ...SIX, throughWeek: 1 })
    expect(p.clinched).toEqual([])
    expect(p.eliminated).toEqual([])
  })
})
