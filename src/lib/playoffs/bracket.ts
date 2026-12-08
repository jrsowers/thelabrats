/**
 * Playoff bracket construction and resolution (§21.3).
 *
 * Pure and configuration-driven — nothing here knows this league has six teams
 * or two byes. Both fall out of `playoffTeamCount`.
 *
 * PAIRING IS A FIXED BRACKET, NOT RESEEDED — CONFIRMED by the commissioner
 * (2026-08-28) and by ESPN's own `playoffReseed: false` (2026-09-06). Six-team
 * field: 3v6 and 4v5 in round one, then #1 plays the 4/5 winner and #2 plays
 * the 3/6 winner. Seeds do not shuffle between rounds, which is what the code
 * below already does.
 *
 * ROUNDS ARE NOT ALL ONE WEEK. ESPN publishes the span per round in
 * `playoffMatchupPeriodLengthByRound`; this league's championship runs two
 * weeks (16-17). Assuming one week each put the final on the wrong week. The
 * week arithmetic now lives in `@/lib/season/calendar`, so the bracket and the
 * recap can never disagree about which week the semifinal is.
 */
import {
  playoffRounds, type PlayoffRoundSpan, type SeasonShape,
} from '@/lib/season/calendar'

export interface Seed {
  seed: number
  seasonTeamId: number
}

export interface BracketSlot {
  /** Present once the participant is known. */
  seed: number | null
  seasonTeamId: number | null
  /** Where an unknown participant comes from, e.g. "Winner 4 vs 5". */
  placeholder: string | null
  /**
   * The game this seat is won in, by id.
   *
   * ⚠️ IDENTITY, NOT THE LABEL. `placeholder` is prose and it CHANGES — a
   * semifinal reads "TBD" in November and "1 vs 4" once the quarterfinals are
   * in. Matching a seat to its source by that string worked on a fresh bracket
   * and silently stopped advancing anybody past round two the moment a label
   * was rewritten, which is exactly when it matters.
   */
  fromGameId: string | null
}

export interface BracketGame {
  id: string
  round: number
  week: number
  /** Last week of a multi-week round. Equal to `week` for a one-week round. */
  weekEnd: number
  label: string
  home: BracketSlot
  away: BracketSlot
  /* ---- Filled by `resolveBracket` from real results. Null until played. ---- */
  homeScore: number | null
  awayScore: number | null
  status: string | null
  winnerSeasonTeamId: number | null
  loserSeasonTeamId: number | null
}

export interface BracketRound {
  round: number
  name: string
  week: number
  weekEnd: number
  games: BracketGame[]
  /** Seeds resting this round. */
  byes: Seed[]
}

const slot = (s: Seed): BracketSlot =>
  ({ seed: s.seed, seasonTeamId: s.seasonTeamId, placeholder: null, fromGameId: null })

/**
 * An empty seat, won in `game`.
 *
 * The prose names the pairing where it is known and the round where it is not,
 * so a championship seat reads "Winner, Semifinals" rather than "Winner TBD" —
 * which is what a reader of the bracket page sees for most of December.
 */
const pending = (game: BracketGame, roundName: string): BracketSlot => ({
  seed: null,
  seasonTeamId: null,
  placeholder: game.label === 'TBD' ? `Winner, ${roundName}` : `Winner ${game.label}`,
  fromGameId: game.id,
})

const unplayed = {
  homeScore: null, awayScore: null, status: null,
  winnerSeasonTeamId: null, loserSeasonTeamId: null,
} as const

/**
 * Build the bracket for `playoffTeamCount` seeds starting at `startWeek`.
 *
 * The field is padded to the next power of two; the difference is byes, awarded
 * to the top seeds. A 6-team field becomes an 8-slot bracket with 2 byes.
 */
export function buildBracket(
  seeds: Seed[],
  playoffTeamCount: number,
  startWeek: number,
  /** Round -> weeks it spans, from ESPN. Missing rounds default to one week. */
  roundLengths: Record<number | string, number> = {},
): BracketRound[] {
  const field = seeds.slice(0, playoffTeamCount)
  if (field.length === 0) return []

  // The calendar owns week arithmetic. `startWeek` is the first playoff week,
  // which is the regular season's length plus one.
  const spans = playoffRounds({
    regularSeasonWeeks: startWeek - 1,
    playoffTeamCount,
    playoffRoundLengths: roundLengths,
  })
  const totalRounds = spans.length

  const bracketSize = 2 ** Math.ceil(Math.log2(Math.max(2, playoffTeamCount)))
  const byeCount = bracketSize - playoffTeamCount

  const byes = field.filter((s) => s.seed <= byeCount)
  const playIn = field.filter((s) => s.seed > byeCount)

  const rounds: BracketRound[] = []

  // Round 1: highest remaining seed meets the lowest, working inward.
  const firstRoundGames: BracketGame[] = []
  for (let i = 0; i < playIn.length / 2; i++) {
    const high = playIn[i]
    const low = playIn[playIn.length - 1 - i]
    firstRoundGames.push({
      id: `r1-g${i + 1}`,
      round: 1,
      week: spans[0].week,
      weekEnd: spans[0].weekEnd,
      label: `${high.seed} vs ${low.seed}`,
      home: slot(high),
      away: slot(low),
      ...unplayed,
    })
  }

  rounds.push({
    round: 1,
    name: spans[0].name,
    week: spans[0].week,
    weekEnd: spans[0].weekEnd,
    games: firstRoundGames,
    byes,
  })

  // Later rounds: byes enter, winners advance. Participants are unknown until
  // played, so slots carry a placeholder describing where they come from.
  let previous = rounds[0]
  for (let round = 2; round <= totalRounds; round++) {
    const span = spans[round - 1]
    const advancing: BracketSlot[] = []

    if (round === 2) {
      // Byes enter here, top seed first.
      for (const b of byes) advancing.push(slot(b))
    }
    for (const g of previous.games) advancing.push(pending(g, previous.name))

    const games: BracketGame[] = []
    for (let i = 0; i < advancing.length / 2; i++) {
      // Fixed bracket: top half meets bottom half.
      const home = advancing[i]
      const away = advancing[advancing.length - 1 - i]
      games.push({
        id: `r${round}-g${i + 1}`,
        round,
        week: span.week,
        weekEnd: span.weekEnd,
        label: home.seed && away.seed ? `${home.seed} vs ${away.seed}` : 'TBD',
        home,
        away,
        ...unplayed,
      })
    }

    const r: BracketRound = {
      round,
      name: span.name,
      week: span.week,
      weekEnd: span.weekEnd,
      games,
      byes: [],
    }
    rounds.push(r)
    previous = r
  }

  return rounds
}

/* ============================================================
   Resolution — filling the bracket in from games that happened
   ============================================================ */

/** A matchup row, as the database stores it. */
export interface PlayedGame {
  week: number
  homeTeamId: number | null
  awayTeamId: number | null
  homeScore: number
  awayScore: number
  status: string
}

const pairKey = (a: number, b: number) => [a, b].sort((x, y) => x - y).join(':')

/**
 * Fill a bracket in from real results, advancing winners round by round.
 *
 * `buildBracket` produces a projection: every slot after round one is a
 * placeholder. That is the right answer in November and the wrong one the
 * moment a playoff game is final, because the bracket page and any recap
 * written from it then cannot say who is still alive.
 *
 * Two things this handles that a naive version does not:
 *
 *   * A ROUND MAY SPAN SEVERAL WEEKS. ESPN's two-week final may arrive as one
 *     row for the round or as one row per week; scores for the same pair
 *     inside a round's week span are summed, which is correct either way.
 *   * A ROUND IS ONLY DECIDED WHEN IT IS OVER. Scores are shown as soon as
 *     they exist, but a winner is only declared once every row for that pair
 *     reads FINAL — so week one of a two-week final advances nobody.
 */
export function resolveBracket(rounds: BracketRound[], played: PlayedGame[]): BracketRound[] {
  const out = rounds.map((r) => ({
    ...r,
    byes: [...r.byes],
    games: r.games.map((g) => ({ ...g, home: { ...g.home }, away: { ...g.away } })),
  }))

  for (const round of out) {
    // Rows inside this round's weeks, grouped by the pair that played.
    const inRound = played.filter(
      (p) => p.week >= round.week && p.week <= round.weekEnd
        && p.homeTeamId != null && p.awayTeamId != null,
    )
    const byPair = new Map<string, PlayedGame[]>()
    for (const p of inRound) {
      const k = pairKey(p.homeTeamId!, p.awayTeamId!)
      byPair.set(k, [...(byPair.get(k) ?? []), p])
    }

    for (const game of round.games) {
      const h = game.home.seasonTeamId
      const a = game.away.seasonTeamId
      if (h == null || a == null) continue

      const rows = byPair.get(pairKey(h, a))
      if (!rows || rows.length === 0) continue

      let home = 0
      let away = 0
      for (const r of rows) {
        home += r.homeTeamId === h ? r.homeScore : r.awayScore
        away += r.homeTeamId === a ? r.homeScore : r.awayScore
      }
      game.homeScore = home
      game.awayScore = away
      // A multi-week round is FINAL only when every week of it is. Taking the
      // status of whichever row happened to be first in the list reported a
      // two-week final as settled after week one, with the second week still
      // scheduled.
      game.status = rows.every((r) => r.status === 'FINAL')
        ? 'FINAL'
        : rows.find((r) => r.status !== 'FINAL')!.status

      if (game.status !== 'FINAL' || home === away) continue
      game.winnerSeasonTeamId = home > away ? h : a
      game.loserSeasonTeamId = home > away ? a : h
    }

    // Seat this round's winners in the next one, replacing their placeholders.
    const next = out.find((r) => r.round === round.round + 1)
    if (!next) continue
    const seedOf = new Map<number, number | null>()
    for (const g of round.games) {
      for (const s of [g.home, g.away]) {
        if (s.seasonTeamId != null) seedOf.set(s.seasonTeamId, s.seed)
      }
    }
    for (const g of next.games) {
      for (const s of [g.home, g.away]) {
        if (s.seasonTeamId != null) continue
        const source = round.games.find((x) => x.id === s.fromGameId)
        if (!source) continue
        if (source.winnerSeasonTeamId == null) {
          // Still unknown, but the source may now have real seeds in it, so
          // "Winner, Semifinals" can become "Winner 1 vs 4".
          s.placeholder = source.label === 'TBD'
            ? `Winner, ${round.name}`
            : `Winner ${source.label}`
          continue
        }
        s.seasonTeamId = source.winnerSeasonTeamId
        s.seed = seedOf.get(source.winnerSeasonTeamId) ?? null
        s.placeholder = null
      }
      if (g.home.seed != null && g.away.seed != null) g.label = `${g.home.seed} vs ${g.away.seed}`
    }
  }

  return out
}

/* ============================================================
   What a playoff week actually is
   ============================================================ */

export type GameKind = 'BRACKET' | 'CONSOLATION' | 'BYE'

export interface ClassifiedGame {
  kind: GameKind
  homeTeamId: number
  /** Null on a bye: ESPN stores a rest week as a matchup with one side. */
  awayTeamId: number | null
  homeScore: number
  awayScore: number
  status: string
  /** Bracket games only: the seed pairing, e.g. "3 vs 6". */
  label: string | null
  /** Bracket games only: what the winner plays for. */
  atStake: string | null
  /** Byes only: true when the resting team is inside the bracket. */
  inBracket: boolean
}

export interface PlayoffWeekState {
  round: PlayoffRoundSpan
  /** The resolved bracket, every round, winners advanced. */
  rounds: BracketRound[]
  /** This week's games, each one classified. */
  games: ClassifiedGame[]
  /** Still able to win the title entering this week. */
  aliveTeamIds: number[]
  /** In the field, already knocked out of the bracket. */
  knockedOutTeamIds: number[]
  /** Never in the field. Playing for pride and draft position. */
  consolationTeamIds: number[]
}

/**
 * Everything a playoff week is, in one call.
 *
 * ⚠️ A PLAYOFF WEEK IS MOSTLY NOT THE PLAYOFFS. In a twelve-team league with a
 * six-team field, week fourteen has two bracket games, two byes and three
 * consolation games — five of the seven rows on the board decide nothing about
 * the title. `matchups.is_playoff` is true for every one of them, because it
 * is derived from ESPN's `playoffTierType !== 'NONE'` and a consolation ladder
 * game carries a tier too. Anything that reads that column alone will report a
 * toilet-bowl game as a quarterfinal.
 *
 * So bracket membership is derived from the bracket instead: a game is a
 * bracket game when the bracket says those two teams meet in this round.
 * Everything else in a playoff week is consolation, whatever ESPN tiers it as.
 */
export function describePlayoffWeek(
  week: number,
  shape: SeasonShape,
  seeds: Seed[],
  /** Every matchup of the season, so earlier rounds can be resolved. */
  played: PlayedGame[],
  /** This week's rows. */
  weekGames: PlayedGame[],
): PlayoffWeekState | null {
  const spans = playoffRounds(shape)
  const round = spans.find((r) => week >= r.week && week <= r.weekEnd)
  if (!round) return null

  const rounds = resolveBracket(
    buildBracket(seeds, shape.playoffTeamCount, shape.regularSeasonWeeks + 1,
      shape.playoffRoundLengths ?? {}),
    played,
  )
  const thisRound = rounds.find((r) => r.round === round.round)
  const field = new Set(seeds.slice(0, shape.playoffTeamCount).map((s) => s.seasonTeamId))

  /** What the winner of a bracket game plays for. */
  const atStake = (game: BracketGame): string => {
    const next = rounds.find((r) => r.round === game.round + 1)
    if (!next) return 'the title'
    // The seat this game feeds, found by the game's id — before it is played
    // the seat is empty and still points back here, and afterwards the winner
    // is sitting in it.
    const slotFor = next.games
      .flatMap((g) => [{ g, s: g.home }, { g, s: g.away }])
      .find(({ s }) => s.fromGameId === game.id)
    const opponent = slotFor
      ? [slotFor.g.home, slotFor.g.away].find((s) => s !== slotFor.s)
      : undefined
    const who = opponent?.seed != null
      ? `the ${ordinal(opponent.seed)} seed`
      : opponent?.placeholder
        ? `whoever survives ${opponent.placeholder.replace(/^Winner /, '')}`
        : 'the other survivor'
    return `a place in the ${next.name} against ${who}`
  }

  const bracketPairs = new Map<string, BracketGame>(
    (thisRound?.games ?? [])
      .filter((g) => g.home.seasonTeamId != null && g.away.seasonTeamId != null)
      .map((g) => [pairKey(g.home.seasonTeamId!, g.away.seasonTeamId!), g]),
  )

  const games: ClassifiedGame[] = weekGames.map((m) => {
    const base = {
      homeTeamId: m.homeTeamId!, awayTeamId: m.awayTeamId,
      homeScore: m.homeScore, awayScore: m.awayScore, status: m.status,
    }
    if (m.homeTeamId == null || m.awayTeamId == null) {
      const resting = m.homeTeamId ?? m.awayTeamId
      return {
        ...base, kind: 'BYE' as const, label: null, atStake: null,
        inBracket: resting != null && field.has(resting),
      }
    }
    const g = bracketPairs.get(pairKey(m.homeTeamId, m.awayTeamId))
    if (!g) {
      return { ...base, kind: 'CONSOLATION' as const, label: null, atStake: null, inBracket: false }
    }
    return {
      ...base, kind: 'BRACKET' as const, label: g.label, atStake: atStake(g), inBracket: true,
    }
  })

  // Alive = playing a bracket game this round, or resting through it.
  const alive = new Set<number>(
    (thisRound?.byes ?? []).map((b) => b.seasonTeamId),
  )
  for (const g of thisRound?.games ?? []) {
    if (g.home.seasonTeamId != null) alive.add(g.home.seasonTeamId)
    if (g.away.seasonTeamId != null) alive.add(g.away.seasonTeamId)
  }

  return {
    round,
    rounds,
    games,
    aliveTeamIds: [...alive],
    knockedOutTeamIds: [...field].filter((id) => !alive.has(id)),
    consolationTeamIds: games
      .filter((g) => g.kind === 'CONSOLATION')
      .flatMap((g) => [g.homeTeamId, g.awayTeamId!])
      .filter((id) => !field.has(id)),
  }
}

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}
