---
name: fantasy-weekly-recap
description: Write and publish the Lab Rats weekly recap — a Shane Gillis-style set about the NFL week tied back to the league's own carnage, bylined by Dr. Bunsen Burner, with a generated featured image. Use after a week's awards publish (Tuesday morning), or when asked for "the recap", "this week's recap", or "the newsletter".
---

# The Weekly Recap

A 9–12 minute read that gives twelve managers the NFL week that mattered and
then makes it personal. Published to `/recaps`, bylined by Dr. Bunsen Burner.

**Read `references/voice.md` before writing a word.** It is the craft spec;
this file is the process.

## The one rule that governs everything

**Every NFL beat must land on somebody in this league.** A recap that reports
the Ravens beating the Colts is a news summary anybody can get elsewhere. A
recap that reports Derrick Henry going for 144 and three scores *and that
Chenell is the only manager who owns him* is the reason this exists.

If an NFL story does not touch a roster in this league, cut it — however good
the joke is. The league is the point; the NFL is the setup.

## Process

### 1. Establish the week, and which recap it is

```bash
set -a; . ./.env.local; set +a
```

The recap covers the week whose awards were just published. Confirm it is
actually settled before writing — a recap of a half-finished week ages badly
within hours.

**There are two recaps, and `gather.ts` tells you which one you are writing.**
Its header reads `=== WEEK 14 — PLAYOFFS ===` or `=== WEEK 7 — REGULAR ===`,
and in the postseason it prints a `⚑ THIS IS A PLAYOFF RECAP` banner with the
round name, who is still alive, and which of the games on the board decide
anything.

A playoff recap is a different article: different structure, no cut line, no
odds, most of the scoreboard decorative, and four seasons ending at once.
**When the banner appears, read `references/playoffs.md` before writing a
word.** Everything in this file still applies — the voice, the research rule,
the roast boundary, the prediction ledger — but the shape comes from there.

The phase is computed, not remembered: `src/lib/season/calendar.ts` derives it
from `regular_season_weeks`, `playoff_team_count` and ESPN's round lengths, and
it is unit tested. Nobody has to know in December that the season ended.

### 2. Pull the league's own week

Run `scripts/gather.ts` (see `references/data.md` for the queries it makes).
It returns, for the week:

- every matchup result and margin
- the twelve published awards and the Position Kings strip
- top starters, worst starters against projection, biggest bench scores
- roster moves, and the standings before and after

**Read the awards first.** They have already found the week's stories — the
engine spent its effort deciding who the Bench Bum is so the recap does not
have to. Do not re-derive them, and never contradict them.

### 2b. Read the season so far

```bash
npx tsx .claude/skills/fantasy-weekly-recap/scripts/recall.ts <week>
```

No database, no env — it reads `src/content/recaps.ts` directly. **A weekly
column that cannot remember last week is twelve disconnected blog posts.** This
prints the four things that continuity actually needs:

1. **Open predictions.** Burner is loudly, confidently wrong about the future
   and owns it the following week — but only if the bill arrives. Every call is
   recorded as a `RecapPrediction` on the recap that made it. Check each against
   this week's results; if one has settled, set `verdict`, `resolvedWeek` and
   `resolution` on it **and say so in the recap**. Taking the loss out loud is
   the whole bit. A prediction still live gets carried, ideally with a line
   about how well it is aging.
2. **Who has been named**, with an OVERDUE flag for anyone missing two weeks
   running. Being ignored stings worse than being roasted, and this is
   impossible to track by feel past about week three.
3. **Imagery already spent**, within this week and across the season. Deliberate
   running bits are an asset; the same picture twice is a tic.
4. **The story so far** — every prior headline, for callbacks.

Then make **new** calls. Every recap ends with predictions, and every one of
them goes into `predictions` on the entry, or the next week has nothing to
collect on.

⚠️ **A CALL THE SCHEDULE HAS ALREADY MADE IS NOT A CALL.** Week 4 predicted
that Ryan Fitzgerald "does not survive the week" after two missed extra points.
Carolina was on bye in week 5 — he carried a 0.00 projection before a ball was
kicked, and was leaving that lineup whatever he had done. It reads like a bold
read on a manager and it was a read of the calendar, and the following week
would have collected it as a hit.

`gather.ts` prints **ON BYE IN WEEK N+1** for exactly this reason. Read it
before writing a prediction about anybody's lineup. The same applies to
anything else already forced — a team mathematically eliminated, a roster rule,
a player on IR.

Burner is allowed to be confidently wrong. He is not allowed to take credit for
a certainty: being wrong is the bit, and this is just claiming a win. If one
gets through, set `verdict: 'void'` with a `resolution` that says why, and own
it out loud in the next recap rather than quietly deleting it.

### 3. Research the NFL week

**`gather.ts` prints LEAGUE NOTES first when there are any.** Those are human
observations from `src/content/league-notes.ts` — things a database query and a
news search both structurally cannot find, because a box score records that a
touchdown was not scored and says nothing about a quarterback deciding not to
score it. Week 3's was exactly that: Trevor Lawrence kneeling at the one-yard
line and handing six points to a rival manager's flex.

Read them before searching, use the verified ones, and **research any note
marked NOT VERIFIED before it goes anywhere near print** — they are
recollections, and recollections are wrong sometimes.

⚠️ **NEVER NAME THE SOURCE OF A NOTE IN THE COPY.** A note's `source` field is
provenance for the writer, not a line in the recap. Week 4 shipped "James tells
me he was trailing by less than half a point" and "There is a wrinkle, and
James raised it himself", which turns a lab journal into an interview and makes
a manager look like he is briefing his own coverage. James: *"I don't want it
to sound like I'm telling you what to write. These recaps are supposed to be
your observations, like a Lab Journal."*

Verify the note, then state the fact in Burner's own voice, as something
observed. If a note cannot be stated without crediting whoever supplied it, it
is not verified enough to print.


Search for the week's results, biggest performances, upsets and injuries.
Then **cross-reference against the roster data from step 2** and keep only what
touches this league.

Prefer, in order:
1. A thing that happened to a player somebody in this league started
2. A thing that happened to a player somebody in this league *benched*
3. A thing that explains an award winner
4. League-wide NFL context that sets up one of the above

⚠️ **Never state a fact about the NFL week from memory.** The model's training
data will be months or years behind the season being recapped. Every score,
stat line and injury goes through a search first.

⚠️ **This includes which team a player is on.** Week 1 shipped a paragraph
built on Isaiah Likely being a Raven. He signed with the Giants in March. The
database had `NYG` on the row the whole time — `gather.ts` prints `nfl_team`
next to every single name — and the sentence was written from memory anyway,
around a joke that needed him to be in Baltimore.

Offseason movement is the single most likely thing to be stale, and a wrong
team is invisible: the sentence still scans, the number is still right, and
only the league notices. **Before naming a player's team, look at the column.**
If a joke depends on where somebody plays, that is the moment to check, not the
moment to trust the draft-night version of the roster in your head.

### 4. Write it

Structure — borrowed from James's own newsletters, not copied. **This is the
regular-season structure. A playoff week uses the one in
`references/playoffs.md`.**

```
Cold open          1–2 full paragraphs. Walk in sideways on one person or one
                   number; let the week's thesis land at the end.
2–4 NFL beats      Bold headline per beat. Score, what happened, who in the
                   league it hit. NOT every game — only the ones that matter here.
THE SCOREBOARD     Every matchup, results and margins.
3–5 league stories One bold heading each. This is the heart of the recap.
PLAYOFF FORECAST   Weeks 9 to the end of the regular season. Who's in, who's
                   out, who's sweating. See the section below — the numbers are
                   not yours to invent. Replaced by BRACKET WATCH in the
                   postseason; a cut line means nothing once there isn't one.
Sign-off           Burner's send-off. The page renders his byline card
                   automatically, so end on prose — do not type a signature.
```

⚠️ **Write it as a set, not as a report.** Paragraphs of three to six sentences
that carry a thought from setup to payoff; one-line paragraphs are rare and
deliberate. Week 5 shipped in clipped declaratives and came back at 6.5/10:
*"almost like notes left behind in a lab journal... a weekly recap should flow
more like narrative storytelling or a journalistic feature."* The cadence
section of `references/voice.md` is the spec and it is the first thing to get
right.

Target **1,900–2,600 words**. Under 1,900 reads thin; over 2,600 stops being a
read and starts being homework.

⚠️ This band was **1,500–2,200 and was raised deliberately** when the voice
changed from clipped declaratives to narrative paragraphs. The same facts cost
more words when they are told rather than listed — week 5 was 1,739 words as a
report and 2,549 as a set, with nothing added and three passes of trimming in
between. Do not hit the old number by going back to the old cadence; that trade
is exactly what the rewrite was undoing.

### 4b. The Playoff Forecast — regular season only

**Every regular-season recap from week 9 onward carries one**, as its own headed
section before the sign-off. In a playoff week it is replaced by BRACKET WATCH
(`references/playoffs.md`): there is no cut line to be above, no magic number to
reach, and ESPN's odds have collapsed to 100% and 0% and describe nothing.
`gather.ts` prints the forecast block only in the regular season, so if it is
not there, do not go looking for the numbers elsewhere. James asked for it on 2026-11-23: *"who's in, who's out,
and who's on the bubble... full of drama and humor with a little sprinkle of
self deprecation."*

`gather.ts` prints a **PLAYOFF PICTURE** block. Everything in it is computed by
`src/lib/standings/playoff-picture.ts` or comes from ESPN, and it is unit
tested. **Write prose about those numbers. Do not produce a seventh one.** The
standings page renders the same figures, so an invented one is contradicted by
a link in the nav.

The five columns and what each is allowed to support:

| Column | Means | Do not |
| --- | --- | --- |
| `status` | CLINCHED and ELIMINATED are **mathematically settled**. IN and BUBBLE are only where a team sits today. | Call a BUBBLE team "out" or an IN team "safe". |
| `ESPN%` | ESPN's own simulation, and the **only** probability in the file. | Treat it as a verdict. A 1.6% team is alive. |
| `GB cut` | Wins behind the last place, ties counted as half. | — |
| `magic` | Extra wins that **guarantee** a place. | Read "—" as elimination; see below. |
| `own fate` | Whether winning out settles it with no help. | — |

⚠️ **The one mistake that would make this section worthless.** A dash in the
magic column means *no number of wins guarantees a place*. That covers a dead
team **and** a live team who needs results elsewhere, and those are completely
different sentences — "Doug is out" versus "Doug needs help". The `status`
column is what tells them apart. Two of the first tests written against this
file got exactly this wrong, which is why it is called out twice.

**Never write a team off who is not ELIMINATED.** In week 10 Justin sat at 0.0%
and was still mathematically alive. "0.0% and still breathing" is a funnier and
truer line than "Justin is eliminated", and the second one is just false.

**Where the drama actually is.** Go looking for the collision, not the table —
the table is already on another page:

- Teams on identical records on opposite sides of the cut.
- A team seeded *above* another with *worse* odds. Week 10 had Mike 5th at
  16.9% and Jesse 9th at 55.4%, which is a story about points-for being a
  tiebreaker and is far better than any list of standings.
- Somebody whose magic number is reachable and somebody whose isn't.
- The gap between where a team sits and what the simulation thinks of them.

**The self-deprecation is Burner's forecasting record, and it is public.** He
keeps an invoice in every recap and he is frequently wrong in it — one for four
on a Monday night, wrong in both halves of a single week 3 sentence, beaten by
double digits twice picking a defense over a quarterback. Let him present the
forecast with total confidence and then undercut it with his own hit rate. The
joke is never that the numbers are unreliable; the numbers are fine. The joke
is the man reading them out.

### 5. Generate the featured image

Higgsfield, via the `generate_image` MCP tool. Model `soul_cinematic`, 16:9.
The house look is in `references/image-prompt.md` — gritty stadium realism
crossed with arcade-football caricature. Feed it the week's defining visual,
not a generic football scene.

Download the result into `public/recaps/week-N.jpg` and reference it from the
recap entry. **Never hotlink** the generator's URL; those expire.

### 6. Check the pronouns and the repeats

```bash
npx tsx .claude/skills/fantasy-weekly-recap/scripts/check-pronouns.ts <week>
```

Then run `recall.ts <week>` once more, now that the draft is in the file — its
"repeats inside week N" pass only works on a recap that exists. It prints every
gendered pronoun sitting near a manager's name. For each one,
decide: does it refer to a **manager** (rewrite) or an **NFL player** (leave
it)? It is a review aid rather than a test on purpose — see the file's header
for why a strict gate would be worse than none. On week 1 it caught two
violations that were already written.

### 7. Publish

Add an entry to `src/content/recaps.ts` with `published: true`, `author: BURNER`
and `coverImage`, then run the gate: `npm test`, `npx tsc --noEmit`,
`npm run build`, `npm run test:responsive`. Commit and push.

## Hard rules

- **Never write a playoff week in the regular season's shape.** `gather.ts`
  says which week it is and `references/playoffs.md` says what to do about it.
  The expensive version of this mistake is a scoreboard that gives a
  consolation game the same weight as a semifinal, in a league where five of
  seven rows on that board decide nothing.
- **American spelling.** Defense, offense, color, gray, judgment, while. The
  list is `src/lib/style/american-english.ts` and a test fails the build on any
  published copy that breaks it. "defence" has reached the league twice.

- **The roast boundary is SOUL.md's, and it is not negotiable.** Managers are
  roasted for *decisions*. NFL players are roasted for *the choice or the
  institution, never the harm*. A concussion, a torn achilles, an arrest, an
  allegation — those are not material. The fantasy consequence of an injury is
  fair game; the injury is not.
- **Use each manager's actual pronouns**, from `src/content/managers.ts`. That
  file is the source of truth and supersedes the old they/them-for-everyone
  default, which existed only because nobody had told us. Never infer a pronoun
  from a name; anyone not in that table takes they/them until they are.
  `check-pronouns.ts` flags any pronoun near a manager that does not match.
- **Never invent a stat.** Every number comes from the gathered data or a
  searched source. A made-up stat in a recap full of real ones is undetectable
  and corrosive.
- **Every manager should appear across a season, not every week.** Being
  ignored stings worse than being roasted, but forcing all twelve into one
  recap produces a list, not a story. Track who has been named lately.
- **Punch at the powerful.** The manager in first gets it hardest. Somebody
  having a genuinely terrible week gets a lighter touch than somebody winning.
