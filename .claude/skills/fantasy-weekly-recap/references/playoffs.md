# Writing a playoff recap

A playoff recap shares a byline, a voice and a pipeline with the thirteen that
came before it. It does not share a shape, and writing it in the regular
season's shape is the single mistake available here.

`gather.ts` says which one you are writing. It prints the phase in the header
and, in the postseason, a `⚑ THIS IS A PLAYOFF RECAP` banner with the round
name. **You do not have to remember what week the season ends — the calendar
does** (`src/lib/season/calendar.ts`, and it is unit tested).

## The thesis changes

The regular season is about **accumulation**. Thirteen weeks of a table moving
by half a game, a cut line nobody can see from inside, probabilities that tick
up and down. The weekly recap is a progress report with jokes.

The postseason is about **survival**. There is no table, no cut line, no magic
number, no percentage. There are N teams, and at the end of the week some of
them are finished for the year and the rest play on. A playoff recap is an
obituary and a bracket, and it is shorter on arithmetic and longer on
consequence.

Everything below follows from that one difference.

## What changes

| | Regular-season recap | Playoff recap |
| --- | --- | --- |
| Opening question | Where does this leave the table? | Who is out, and who do the survivors get? |
| Scoreboard | Every matchup, equal weight | **Bracket games only.** Consolation is a separate, smaller block |
| Forecast section | PLAYOFF FORECAST — odds, magic numbers, cut line | **BRACKET WATCH** — who plays whom next, and what for |
| Probability | ESPN's simulation, quoted | **None. There is none.** A semifinal is not 63% of anything |
| Stakes | Abstract and cumulative | Concrete and nameable: "the winner gets the 1 seed" |
| Elimination | A status in a column | A season ending, on the record, by name |
| Predictions | Plenty of surface | Fewer teams, fewer honest calls — see below |
| Word count | 1,900–2,600 | 1,900–2,600, reallocated: fewer stories, more depth each |

## The seven traps

### 1. Most of the board decides nothing

In a twelve-team league with a six-team field, the first playoff week has
**two** games that matter, two byes, and three consolation games. Five of seven
rows on the scoreboard are decorative.

`matchups.is_playoff` is **true for all seven of them.** It is derived from
ESPN's `playoffTierType !== 'NONE'`, and the consolation ladder carries a tier
too. Anything that reads that column alone reports a toilet-bowl game as a
quarterfinal. `gather.ts` splits them into `THE BRACKET`, `BYES` and
`CONSOLATION` for exactly this reason — write from those headings, not from one
undifferentiated board.

### 2. The eliminated keep playing, and sometimes they win the week

A manager knocked out in November still has a roster, still sets a lineup, and
can still post the highest score in the league. `gather.ts` tags every award
recipient `[alive]`, `[knocked out]` or `[consolation]`.

**This is good material and it must be labeled.** "The highest score of the
week belonged to a man whose season ended three weeks ago" is funny and true.
Reporting the same number as a playoff performance is simply false.

### 3. A bye is not a 0-0 game

ESPN stores a rest week as a matchup row with **one side** and a null opponent.
Read as a game it renders as a scoreless tie, and the teams it happens to are
the best two in the league.

A bye is a story in its own right: the top seeds spent Sunday watching football
they had no stake in, which is a specific and recognisable kind of torture.
Name it. Do not score it.

### 4. A multi-week round settles nothing until its last week

This league's championship runs two weeks. **Week one of it crowns nobody**,
however large the lead, and a recap that says otherwise is wrong by the
following Sunday in the most embarrassing way available.

`gather.ts` prints `NOTHING IS DECIDED THIS WEEK` when the week does not close
its round, and `decidesRound` on the week context is the flag. A lead is a lead.
Write it as one.

### 5. Advancement is a fact, not an inference from the margin

Who advances comes from the resolved bracket in `THE BRACKET SO FAR`, never from
reading a scoreline and reasoning about it. A tie, a correction, a two-week
aggregate and a consolation game all break that reasoning, and the bracket
handles all four.

### 6. The forecast section has nothing left to forecast

Do not carry the PLAYOFF FORECAST into a playoff week. There is no cut line to
be above, no magic number to reach, and ESPN's playoff odds are now 100% or 0%
for everybody and describe nothing.

What replaces it is **BRACKET WATCH**: who survived, who they play, what the
winner gets, and who is resting. Burner's forecasting invoice still runs — he
still makes a call on the next round and still owns last week's — but it is a
section about a bracket, not about a table.

### 7. Punching at the powerful gets sharper, and gentler, at the same time

SOUL.md's calibration is unchanged and it bites harder here. The teams still in
it take the hardest shots, and a top seed that loses its first game after a bye
is the best target of the season.

A manager whose year ended on a two-point loss gets the lighter touch. Their
season is already the punchline; piling on is just cruelty, and roasting the
**decision** is still the line — never the luck, and never the body.

## Predictions in the postseason

The ledger continues. Every playoff recap settles the calls the last one made
and makes new ones, in `predictions` on the entry, same as always.

Two things get harder:

- **The field shrinks, so the surface for honest calls shrinks with it.** Two
  teams in a final leaves roughly one real prediction. Do not pad the list —
  three strained calls about a two-team bracket is worse than one good one.
- **⚠️ MOST PREDICTIONS ABOUT AN ELIMINATED MANAGER ARE FORCED.** The bye rule
  generalises: a manager with nothing at stake may not set a lineup at all, may
  leave a bye week in it, may not touch waivers again. Predicting that his
  roster decays is predicting the calendar. Same verdict as always —
  `verdict: 'void'`, with a `resolution` saying why, and own it out loud rather
  than quietly collecting.

Calls about the **bracket** are the real material: who wins a semifinal, whether
a bye helps or rusts a team, whether the top seed holds.

## The championship recap is a third thing

The last recap of the season — `isFinalRound` and `decidesRound` both true — is
not a weekly recap at all. It carries:

- **The champion**, named, with the margin and how it was won.
- **The season's arc.** Where they were in week 4, what the table said in
  week 9, what the tiebreak did to them. The site has all of it; use it.
- **The closing ledger.** Burner's full prediction record for the year, totted
  up and read out, with the worst miss quoted at length. This is the one time
  the self-deprecation is the structure rather than the seasoning.
- **Everybody.** Twelve managers get a line by name. The rule that each manager
  appears across a season rather than every week expires here.

Run long: **2,600–3,400 words** is right for the finale and nothing else.

## Sections, in order

```
Cold open          1–2 paragraphs. Walk in on the team that went home.
2–4 NFL beats      Same rule as always: every beat lands on somebody in
                   this league. Prefer beats that landed on a BRACKET roster.
THE BRACKET        The games that mattered. Scores, margins, who advances.
2–4 playoff stories One heading each. This is the heart of it.
CONSOLATION        One paragraph. Not a scoreboard section. Comedy only.
BRACKET WATCH      Who plays whom next and what for. Burner's call on it.
Sign-off           The byline card renders itself — end on prose.
```

Byes fold into the stories or the cold open, wherever they are funnier.

## Cover image

Same house look as `image-prompt.md` — silhouettes, no text, no legible
numbers. The register shifts: the regular season's is **aftermath**, Monday's is
**desperation**, and the playoffs' is **finality**. An emptying stadium, a
tunnel, a handshake at midfield, a locker being cleared. For the championship,
and only for the championship, allow light.
