/**
 * The season calendar — which kind of week a week is.
 *
 * This is the file that stops the recap from printing a playoff forecast and a
 * cut line in January. Nothing here may hardcode this league's thirteen weeks
 * or six playoff places; every case states its own shape.
 */
import { describe, it, expect } from 'vitest'
import {
  describeWeek, lastSelectableWeek, playoffRounds, playoffRoundCount, regularSeasonOnly,
  type SeasonShape,
} from '@/lib/season/calendar'

/** This league in 2026: 13 regular-season weeks, 6 places, two-week final. */
const LAB_RATS: SeasonShape = {
  regularSeasonWeeks: 13,
  playoffTeamCount: 6,
  playoffRoundLengths: { '1': 1, '2': 1, '3': 2 },
}

describe('lastSelectableWeek', () => {
  it('reaches past the regular season, all year', () => {
    expect(lastSelectableWeek(LAB_RATS, 3)).toBe(16)
    expect(lastSelectableWeek(LAB_RATS, 15)).toBe(16)
  })

  it('offers the second week of a two-week final only once it is being played', () => {
    expect(lastSelectableWeek(LAB_RATS, 16)).toBe(16)
    expect(lastSelectableWeek(LAB_RATS, 17)).toBe(17)
  })

  it('never runs past the end of the season', () => {
    expect(lastSelectableWeek(LAB_RATS, 18)).toBe(17)
  })

  it('stops at the regular season in a league with no playoffs', () => {
    expect(lastSelectableWeek({ regularSeasonWeeks: 14, playoffTeamCount: 0 }, 9)).toBe(14)
  })
})

describe('describeWeek — this league', () => {
  it('calls the regular season the regular season', () => {
    expect(describeWeek(1, LAB_RATS).phase).toBe('REGULAR')
    expect(describeWeek(13, LAB_RATS).phase).toBe('REGULAR')
    expect(describeWeek(13, LAB_RATS).round).toBeNull()
  })

  it('names the round a playoff week belongs to', () => {
    expect(describeWeek(14, LAB_RATS).round?.name).toBe('Quarterfinals')
    expect(describeWeek(15, LAB_RATS).round?.name).toBe('Semifinals')
    expect(describeWeek(16, LAB_RATS).round?.name).toBe('Championship')
    expect(describeWeek(17, LAB_RATS).round?.name).toBe('Championship')
  })

  it('knows week one of the two-week final settles nothing', () => {
    const first = describeWeek(16, LAB_RATS)
    expect(first.weekOfRound).toBe(1)
    expect(first.decidesRound).toBe(false)
    expect(first.isFinalRound).toBe(true)

    const second = describeWeek(17, LAB_RATS)
    expect(second.weekOfRound).toBe(2)
    expect(second.decidesRound).toBe(true)
  })

  it('reports every one-week round as decided by its only week', () => {
    expect(describeWeek(14, LAB_RATS).decidesRound).toBe(true)
    expect(describeWeek(15, LAB_RATS).decidesRound).toBe(true)
  })

  it('ends the season after the final round, not after the final round starts', () => {
    expect(describeWeek(17, LAB_RATS).finalWeek).toBe(17)
    expect(describeWeek(18, LAB_RATS).phase).toBe('OFFSEASON')
  })

  it('has a phase for a week before the season', () => {
    expect(describeWeek(0, LAB_RATS).phase).toBe('PRESEASON')
  })
})

describe('describeWeek — other league shapes', () => {
  it('handles a four-team field with no byes and no long rounds', () => {
    const shape: SeasonShape = { regularSeasonWeeks: 14, playoffTeamCount: 4 }
    expect(describeWeek(14, shape).phase).toBe('REGULAR')
    expect(describeWeek(15, shape).round?.name).toBe('Semifinals')
    expect(describeWeek(16, shape).round?.name).toBe('Championship')
    expect(describeWeek(17, shape).phase).toBe('OFFSEASON')
  })

  it('names four rounds from the end for a large field', () => {
    const shape: SeasonShape = { regularSeasonWeeks: 12, playoffTeamCount: 16 }
    expect(playoffRounds(shape).map((r) => r.name))
      .toEqual(['First Round', 'Quarterfinals', 'Semifinals', 'Championship'])
  })

  it('pads an odd field to a power of two', () => {
    expect(playoffRoundCount(6)).toBe(3)
    expect(playoffRoundCount(5)).toBe(3)
    expect(playoffRoundCount(4)).toBe(2)
    expect(playoffRoundCount(2)).toBe(1)
  })

  it('has no postseason at all when there is no field', () => {
    const shape: SeasonShape = { regularSeasonWeeks: 13, playoffTeamCount: 0 }
    expect(playoffRounds(shape)).toEqual([])
    expect(describeWeek(14, shape).phase).toBe('OFFSEASON')
    expect(describeWeek(13, shape).finalWeek).toBe(13)
  })

  it('pushes later rounds back when an early round runs long', () => {
    const shape: SeasonShape = {
      regularSeasonWeeks: 13, playoffTeamCount: 6, playoffRoundLengths: { 1: 2 },
    }
    expect(playoffRounds(shape).map((r) => [r.week, r.weekEnd]))
      .toEqual([[14, 15], [16, 16], [17, 17]])
  })

  it('treats a zero, negative or missing round length as one week', () => {
    const shape: SeasonShape = {
      regularSeasonWeeks: 13, playoffTeamCount: 6, playoffRoundLengths: { 1: 0, 2: -3 },
    }
    expect(playoffRounds(shape).map((r) => r.week)).toEqual([14, 15, 16])
  })
})

describe('regularSeasonOnly', () => {
  // Standings, records and the tiebreak rule are defined over the regular
  // season. A quarterfinal win is not a fourteenth regular-season win, and
  // anything that adds it to a W-L column has changed what the column means.
  const games = [{ week: 12 }, { week: 13 }, { week: 14 }, { week: 17 }]

  it('drops the postseason', () => {
    expect(regularSeasonOnly(games, LAB_RATS)).toEqual([{ week: 12 }, { week: 13 }])
  })

  it('keeps everything while the regular season is still running', () => {
    expect(regularSeasonOnly([{ week: 1 }], LAB_RATS)).toHaveLength(1)
  })
})
