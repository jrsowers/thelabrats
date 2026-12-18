import { describe, it, expect } from 'vitest'
import {
  teamEfficiency, seasonEfficiency, type EfficiencyWeek,
} from '@/lib/lineup/efficiency'

/** QB, RB, WR, FLEX — small enough to reason about, big enough to be a real assignment. */
const SEATS = [0, 2, 4, 23]

const player = (id: number, points: number, slots: number[]) => ({
  espnPlayerId: id, name: `P${id}`, points, eligibleSlots: slots,
})

/** A roster whose optimum is 100 and whose manager started 80. */
const WEEK = (seasonTeamId: number, week: number, actual: number): EfficiencyWeek => ({
  seasonTeamId,
  week,
  actual,
  roster: [
    player(1, 30, [0, 7, 20]),     // QB
    player(2, 25, [2, 23, 20]),    // RB
    player(3, 25, [4, 3, 23, 20]), // WR
    player(4, 20, [4, 3, 23, 20]), // WR, into the flex
    player(5, 5, [2, 23, 20]),     // the guy who should have been benched
  ],
})

describe('teamEfficiency', () => {
  it('measures the gap between what was started and what was available', () => {
    const row = teamEfficiency(1, [WEEK(1, 1, 80)], SEATS)
    expect(row.optimal).toBe(100)
    expect(row.actual).toBe(80)
    expect(row.left).toBe(20)
    expect(row.efficiency).toBeCloseTo(0.8, 10)
    expect(row.weeksCounted).toBe(1)
  })

  it('gives a perfect lineup 100% and nothing left behind', () => {
    const row = teamEfficiency(1, [WEEK(1, 1, 100)], SEATS)
    expect(row.efficiency).toBe(1)
    expect(row.left).toBe(0)
  })

  it('never reports a negative amount left on the bench', () => {
    // A roster that disagrees with itself — a player started in a slot he is
    // not eligible for — must not publish "minus six points on the bench".
    const row = teamEfficiency(1, [WEEK(1, 1, 106)], SEATS)
    expect(row.left).toBe(0)
  })

  it('aggregates across weeks', () => {
    const row = teamEfficiency(1, [WEEK(1, 1, 80), WEEK(1, 2, 90), WEEK(1, 3, 100)], SEATS)
    expect(row.actual).toBe(270)
    expect(row.optimal).toBe(300)
    expect(row.efficiency).toBeCloseTo(0.9, 10)
    expect(row.weeksCounted).toBe(3)
  })

  it('skips a week with nothing to optimize rather than calling it 0%', () => {
    // ⚠️ An empty roster is not a 0% week. Counting it would put a confident
    // zero into a sentence about somebody's competence — and the weeks most
    // likely to be empty are a team's ingest gaps, not its mistakes.
    const empty: EfficiencyWeek = { seasonTeamId: 1, week: 2, actual: 0, roster: [] }
    const row = teamEfficiency(1, [WEEK(1, 1, 80), empty], SEATS)
    expect(row.weeksCounted).toBe(1)
    expect(row.efficiency).toBeCloseTo(0.8, 10)
  })

  it('reports no efficiency at all when no week counted', () => {
    const row = teamEfficiency(1, [{ seasonTeamId: 1, week: 1, actual: 0, roster: [] }], SEATS)
    expect(row.efficiency).toBeNull()
    expect(row.worstWeek).toBeNull()
    expect(row.bestWeek).toBeNull()
  })

  it('names the worst and best weeks by points left behind', () => {
    const row = teamEfficiency(1, [WEEK(1, 1, 95), WEEK(1, 2, 60), WEEK(1, 3, 100)], SEATS)
    expect(row.worstWeek).toMatchObject({ week: 2, left: 40 })
    expect(row.bestWeek).toMatchObject({ week: 3, left: 0 })
  })

  it('ignores other teams\' weeks', () => {
    const row = teamEfficiency(1, [WEEK(1, 1, 80), WEEK(2, 1, 50)], SEATS)
    expect(row.weeksCounted).toBe(1)
    expect(row.actual).toBe(80)
  })

  it('returns weeks in week order however they arrive', () => {
    const row = teamEfficiency(1, [WEEK(1, 3, 100), WEEK(1, 1, 80), WEEK(1, 2, 90)], SEATS)
    expect(row.byWeek.map((w) => w.week)).toEqual([1, 2, 3])
  })
})

describe('seasonEfficiency', () => {
  it('ranks on the ratio, not on raw points left behind', () => {
    // The big roster leaves more points on its bench in absolute terms and is
    // still the better-managed team. Ranking on `left` would invert this.
    const big: EfficiencyWeek = {
      seasonTeamId: 1, week: 1, actual: 185,
      roster: [
        player(1, 60, [0, 20]), player(2, 50, [2, 20]),
        player(3, 50, [4, 20]), player(4, 40, [4, 3, 23, 20]),
        player(5, 10, [2, 23, 20]),
      ],
    }
    const small: EfficiencyWeek = {
      seasonTeamId: 2, week: 1, actual: 52,
      roster: [
        player(6, 20, [0, 20]), player(7, 15, [2, 20]),
        player(8, 15, [4, 20]), player(9, 10, [4, 3, 23, 20]),
        player(10, 5, [2, 23, 20]),
      ],
    }
    const rows = seasonEfficiency([big, small], SEATS)
    expect(rows[0].seasonTeamId).toBe(1)
    expect(rows[0].left).toBeGreaterThan(rows[1].left)
    expect(rows[0].efficiency!).toBeGreaterThan(rows[1].efficiency!)
  })

  it('covers every team that appears in the weeks', () => {
    const rows = seasonEfficiency([WEEK(1, 1, 80), WEEK(2, 1, 90), WEEK(3, 1, 100)], SEATS)
    expect(rows.map((r) => r.seasonTeamId)).toEqual([3, 2, 1])
  })

  it('sorts a team with no countable week to the bottom rather than crashing', () => {
    const rows = seasonEfficiency(
      [WEEK(1, 1, 80), { seasonTeamId: 2, week: 1, actual: 0, roster: [] }],
      SEATS,
    )
    expect(rows.map((r) => r.seasonTeamId)).toEqual([1, 2])
    expect(rows[1].efficiency).toBeNull()
  })

  it('returns nothing for no weeks', () => {
    expect(seasonEfficiency([], SEATS)).toEqual([])
  })
})
