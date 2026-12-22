/**
 * Weekly recaps — a deliberately small, file-based CMS.
 *
 * There will be at most 14 of these in a season. A hosted CMS would add an
 * account, an API, a build hook and a failure mode, to manage fourteen
 * documents that live happily in version control beside the code that renders
 * them.
 *
 * To publish: add an entry, set `published: true`, commit. The archive and the
 * individual pages both read from here.
 *
 * Written by the `fantasy-weekly-recap` skill, which carries the voice spec, the
 * research process and the roast boundary. Every number in a recap comes from
 * the awards engine or a searched source — nothing here is computed by an LLM.
 */
import { BURNER, type Author } from './author'

export type RecapBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'stat'; label: string; value: string; note?: string }
  | { type: 'quote'; text: string; attribution?: string }
  /**
   * A week's matchups. A real block rather than prose, because six scores
   * written as sentences is a wall of numbers nobody parses — week 1 shipped
   * them that way and they were unreadable. Higher score first in each row.
   *
   * `live` marks a week still being PLAYED: the rows are leading and trailing,
   * not winner and loser, and the block labels itself accordingly.
   */
  | { type: 'scoreboard'; rows: ScoreboardRow[]; live?: boolean }

/**
 * A call Burner made on the record.
 *
 * Structured rather than left in the prose so the next recap can be *made* to
 * account for it. He is supposed to be confidently wrong in public and own it
 * the following week, and that only works if the bill actually arrives —
 * `scripts/recall.ts` prints every open prediction before a recap is written,
 * and the skill requires each one to be resolved or explicitly carried.
 */
export interface RecapPrediction {
  /** Stable handle. Referenced by the week that settles it. */
  id: string
  /** The claim, in one line. */
  claim: string
  /**
   * Left unset while the prediction is still live.
   *
   * `void` means it was never a prediction: the outcome was already forced
   * when it was written, by a bye, an elimination or a rule. It is settled
   * without being scored, because collecting on a certainty is worse than
   * being wrong — being wrong is the bit, and this is just taking credit.
   */
  verdict?: 'correct' | 'wrong' | 'partial' | 'void'
  /** Week the verdict was rendered. */
  resolvedWeek?: number
  /** The line he actually used to settle it, so it is never re-litigated. */
  resolution?: string
}

export interface ScoreboardRow {
  /**
   * The higher score. Named `top`/`bottom` rather than `winner`/`loser`
   * because on a Monday board nobody has won anything yet, and a type that
   * lies is a bug waiting for somebody to trust it.
   */
  top: string
  topScore: number
  bottom: string
  bottomScore: number
  /** Shown after the margin. On a live board: what is still to come. */
  note?: string
}

/**
 * Which series a post belongs to.
 *
 * `recap` runs on Tuesday and looks BACKWARD at a settled week. `miracles`
 * runs on Monday morning and looks FORWARD at a week still in flight, when
 * three matchups are undecided and the only thing left is one football game.
 * They share a byline, a cover treatment and a publishing pipeline; they do
 * not share a tense, and almost every mistake available here is a tense
 * mistake — a Monday post that says "won" instead of "leads" is wrong by
 * Tuesday and cannot be unpublished from anybody's memory.
 */
export type Series = 'recap' | 'miracles' | 'feature'

export const SERIES_LABEL: Record<Series, string> = {
  recap: 'Weekly Recap',
  miracles: 'Monday Night Miracles',
  feature: 'Special Report',
}

/**
 * The archive and the article foot both need a call to action, and both used to
 * build one from `series === 'miracles' ? … : 'Read the recap'`. That ternary
 * calls anything which is not Monday Night Miracles a recap, which was fine
 * while there were two series and wrong the moment there were three.
 */
export const SERIES_CTA: Record<Series, string> = {
  recap: 'Read the recap',
  miracles: 'Read the preview',
  feature: 'Read the report',
}

export interface Recap {
  /** URL segment: /recaps/<slug> */
  slug: string
  /** Defaults to 'recap' for everything written before the series split. */
  series?: Series
  week: number
  /**
   * Overrides the "Week N" chip and the numeral burned onto the cover art.
   * A season review labelled "Week 15" is a lie about its own scope: it was
   * published in week 15 and it covers weeks 1-13.
   */
  weekLabel?: string
  /** Headline. Written like a broadcast, not a report (SOUL.md). */
  title: string
  /** One or two sentences for the archive card. */
  summary: string
  publishedAt: string
  /** Set false to keep a draft out of the archive. */
  published: boolean
  /**
   * Featured image under /public. Optional on purpose: without one the cover
   * falls back to a generated treatment, so a missing image never holds up a
   * recap that is otherwise finished.
   */
  coverImage?: string
  coverAlt?: string
  /**
   * Optional so the type does not lie, but in practice every recap is bylined —
   * the archive shows the byline on every card, and one card without a face in
   * a row of faces reads as a bug rather than a distinction.
   */
  author?: Author
  /** Calls made on the record this week. See RecapPrediction. */
  predictions?: RecapPrediction[]
  body: RecapBlock[]
}

export const RECAPS: Recap[] = [
  {
    slug: 'week-15-james-scored-164-and-went-home',
    week: 15,
    title: 'Chenell Scored 120.5 And Is In The Final. James Scored 164.9 And Is Not.',
    summary:
      'The two best scores in the league met in one semifinal, and Jesse won it by 8.4 for his eighth straight. Evan had 33.0 points of quarterback on his bench and lost to Chenell by 7.3. The defending champion plays the man who was 2-5, across two weeks, starting at Christmas.',
    publishedAt: '2026-12-22',
    published: true,
    coverImage: '/recaps/week-15.jpg',
    coverAlt:
      'A lone football player in silhouette, helmet on and head bowed, stands in a dark concrete stadium tunnel with an empty floodlit field glowing behind him.',
    author: BURNER,
    predictions: [
      {
        id: 'jesse-leads-after-week-16',
        claim: 'Jesse leads Chenell at the end of week 16, with the second week of the final still to play.',
      },
      {
        id: 'allen-throws-moore-a-touchdown',
        claim: 'Josh Allen throws DJ Moore a touchdown in Denver on Christmas, and it pays both finalists at once.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'At about twenty past ten last night, James was 3.3 points from the championship. He’d started Monday down 20.8 to Jesse with Patrick Mahomes and the Chiefs defense to come, Kansas City was winning, and ESPN’s projection had been telling him he’d get there since Sunday afternoon. That’s roughly thirty hours of a computer patting a man on the head.',
      },
      {
        type: 'paragraph',
        text: 'He finished 8.4 short. James spent the last hour of his season going backward, with both of his remaining players still on the field and nothing he could do about either of them. He scored 164.9 points in a semifinal. Over on the other side of the bracket, Chenell scored 120.5, and she’s playing for the title.',
      },
      { type: 'heading', text: 'PATRIOTS 23, CHIEFS 20 — The Touchdowns Went To The Wrong House' },
      {
        type: 'paragraph',
        text: 'A defense in this league walks in the door with fifteen points and spends the evening handing them back, so James was within six almost as soon as the ball was kicked. All he needed after that was for Mahomes to be a vaguely recognizable version of Mahomes. Mahomes went 13 of 27 for 109 yards, the fewest he’s ever thrown for in a game he finished, and he didn’t throw a touchdown. That’s 6.5 points on a projection of 22.6.',
      },
      {
        type: 'paragraph',
        text: 'Kansas City did score touchdowns. Kenneth Walker III ran in both of them, from two yards and from ten. If Mahomes flips those two little balls to anybody at all instead of handing them off, James is in the final. They went to Walker, and Walker belongs to Bree, who needed 26.8 from him to beat Keshia in a game that decides nothing. He gave her 24.3. She lost too.',
      },
      {
        type: 'paragraph',
        text: 'So the two touchdowns that would’ve saved James’s season were delivered to a different address, where they also didn’t help. Then Tommy DeVito converted a fourth down in the final two minutes, found Hunter Henry in the end zone with eight seconds left, and took three more points off James’s defense on the way out. He was already beaten by then. It was like having the toaster repossessed from a house that had burned down.',
      },
      { type: 'heading', text: 'BILLS 34, BEARS 28 — Jesse Started Both Quarterbacks' },
      {
        type: 'paragraph',
        text: 'Last week Jesse had money on both horses in a shootout and I thought that was excessive. On Saturday night he started Josh Allen and Caleb Williams, who were playing each other. Allen threw four touchdowns and came back from 14-0 down. Williams threw for 391 yards, ran one in, and lost by six, which I’m sure bothered somebody.',
      },
      {
        type: 'paragraph',
        text: 'It did not bother Jesse. He got 41.5 from one and 34.0 from the other, and that’s 75.6 points from two men in one stadium, or two-thirds of what Evan’s entire roster managed all week. Allen takes The Prime Specimen for the second week running. At this point it’s less an award than a parking space.',
      },
      {
        type: 'paragraph',
        text: 'Two of Allen’s four touchdowns went to DJ Moore, who had six catches for 113 yards and 26.3 points for Chenell. Another went to Khalil Shakir, whose 22.5 was admired from Tyler’s bench. Hold on to that Allen-to-Moore connection. It’s about to become everybody’s problem.',
      },
      { type: 'heading', text: 'FALCONS 22, COMMANDERS 21 — James Found Thirty-One Points In Evan’s Recycling' },
      {
        type: 'paragraph',
        text: 'James lost Trevor Lawrence to a concussion, officially ruled out on Friday. Tyler lost Drake London to one early in this game and took a zero for it. The only chart I’m licensed to read is the one at the eye doctor, and I’ve failed it twice, so I’m moving along.',
      },
      {
        type: 'paragraph',
        text: 'James had already solved it. On Wednesday morning, two days before Lawrence was ruled out, he picked up Andy Dalton, who is 39 years old and was projected for 15.5. Dalton threw for 309 yards and three touchdowns, the last one from 29 yards out on fourth down, then hit the two-point conversion to win it and end a six-game losing streak. He gave James 31.3 and The Waiver Wire Wizard.',
      },
      {
        type: 'paragraph',
        text: 'Two weeks earlier, that same Andy Dalton was sitting on Evan’s bench. Evan let him go. If you’re starting to suspect that this report has a theme about Evan and quarterbacks, you’re reading ahead, and I respect it.',
      },
      { type: 'heading', text: 'PANTHERS 45, BENGALS 20 — All Four Semifinalists Were In The Room' },
      {
        type: 'paragraph',
        text: 'Jesse got 24.5 from Chuba Hubbard. James got 22.6 from Ja’Marr Chase in a blowout loss. Evan had Joe Burrow for 21.2 on one sideline and Tommy Tremble for 14.0 on the other. Bryce Young threw for 340 yards and four touchdowns, and Chenell, who owns one of his receivers, got 3.3 from Jalen Coker.',
      },
      {
        type: 'paragraph',
        text: 'The receiver she didn’t own was Tetairoa McMillan, who caught touchdowns of 56 and 36 yards in the first quarter and scored 31.6 for Mike. Young scored 38.5 for Tyler. Mike and Tyler were playing each other, so every one of those bombs went off in both kitchens at the same time.',
      },
      { type: 'heading', text: 'THE BRACKET' },
      {
        type: 'paragraph',
        text: 'Two rows. I’ve put them in bracket order and not in order of quality, because in order of quality the losing side of the second one sits on top of the winning side of the first.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Da Reigning Champ', topScore: 120.5, bottom: 'Burrow My Burden', bottomScore: 113.2, note: 'Chenell advances to the final.' },
          { top: 'Mr. Anderson', topScore: 173.3, bottom: 'Soft Tissue Issues', bottomScore: 164.9, note: 'Jesse advances to the final.' },
        ],
      },
      { type: 'heading', text: 'Evan Has Two Quarterbacks And A Gift' },
      {
        type: 'paragraph',
        text: 'Last week Evan started Fernando Mendoza and benched Shedeur Sanders. Mendoza scored 10.3 and Sanders scored 17.7. I let it go, in print, on the grounds that he’d followed the projections and a reasonable person does that. Evan evidently looked at that result, thought about it, and on Wednesday morning he switched them.',
      },
      {
        type: 'paragraph',
        text: 'Sanders threw two interceptions, lost a fumble and scored 6.5 in a 21-13 loss to the Giants. Mendoza threw two touchdowns against Denver and ran for a third from 56 yards out, stumbling through most of the Broncos’ defense on the way, and scored 33.0 from Evan’s bench. That’s The Understudy. Evan lost by 7.3.',
      },
      {
        type: 'paragraph',
        text: 'I have to be fair here, and I hate it. The projection liked Sanders by a couple of points, so for the second week in a row the decision was completely defensible. But across two playoff games that lineup spot paid Evan 16.9 points, and if he’d simply done the opposite both times it would’ve paid him 50.7. I’ve compared myself to a coin all season and never once felt sorry for the other guy until now.',
      },
      {
        type: 'paragraph',
        text: 'The running backs I won’t defend. Last week he had two of them, one projected higher than the other, started the smaller number and got away with it. This week he had Raheim Sanders at 11.6 and Tyler Allgeier at 10.7, started the smaller number, and it cost him another 5.3. I told you all he was the guy who leaves the good bottle in the car. He’s now left it there twice, and this time they towed the car.',
      },
      {
        type: 'paragraph',
        text: 'And still, a fifth seed who got in on a tiebreak was 19 points up on the defending champion late on Sunday afternoon. Evan was the last man in this league I’d have trusted with a lead, and he very nearly made it stand up.',
      },
      { type: 'heading', text: 'Chenell Won A Semifinal By Falling Forward Six Yards' },
      {
        type: 'paragraph',
        text: 'Here’s how the lead went away. Dak Prescott threw for 181 yards and no touchdowns in Los Angeles, which for a fantasy quarterback is a polite way of not showing up. He also ran for three scores. They covered one yard, one yard and four yards. Six yards of travel, eighteen points, and Chenell was in front for good by the end of the third one. Dallas lost 30-23 and got eliminated. Dak is having a much better year in her living room than he is at work.',
      },
      {
        type: 'paragraph',
        text: 'The rest of it was not pretty. Coker, Isaiah Likely and Jacory Croskey-Merritt combined for 7.7 points between the three of them. Tyler, who isn’t in the playoffs, outscored her by less than a tenth of a point. She put DeVonta Smith into her lineup late on Saturday afternoon, looked at it for five minutes, and took him back out. He caught a 73-yard touchdown and scored 17.9 on her bench.',
      },
      {
        type: 'paragraph',
        text: 'She survived all of it, because she always does, and because of Cam Ward. Ward gave her 22.8, his sixth straight week over twenty since she claimed him in November. Evan drafted him and sat him for five weeks. James had him next and cut him at Halloween. Then Chenell, Jesse and Jay all put in a claim on the same morning, and Chenell got him.',
      },
      {
        type: 'paragraph',
        text: 'So all four semifinalists have had their hands on Cam Ward or tried to, and the one still holding him is the one who won last year. People keep calling Chenell lucky, and by people I mean me. I’ve been watching her for fifteen weeks and what she actually does is stand near the exit while everybody else throws things away.',
      },
      { type: 'heading', text: 'James Played The Best Game Anybody’s Played Against Jesse In Two Months' },
      {
        type: 'paragraph',
        text: 'James’s 164.9 was the second-best score in the league this week. It would’ve beaten Chenell by 44 and Evan by almost 52. Seven of his starters beat their projections, for Slay Girl Slay. It’s the third-highest losing score of the season, and it comes with The Bad Beat and, for making eleven roster moves and still going home, The Galaxy Brain. Four awards. He could open a shop.',
      },
      {
        type: 'paragraph',
        text: 'I went through his bench looking for the mistake, because that’s my job and I enjoy it. The only move that wins him this game is sitting Patrick Mahomes for Braelon Allen. If James had done that on Sunday morning, I’d have called the authorities. So there isn’t a mistake. He did everything right for a week and got beaten by the one part he had every reason not to check.',
      },
      {
        type: 'paragraph',
        text: 'Yesterday I called that lineup a pension plan and wondered out loud whether the pension pays on a Monday. It turns out the pension went 13 of 27.',
      },
      { type: 'heading', text: 'Jesse Has Won Eight Straight And Would Like You To Stop Being Surprised' },
      {
        type: 'paragraph',
        text: 'Somebody had to be on the other end of that, and it was the same man it’s been since October. Jesse was 2-5. He’s now won eight in a row, the last two of them at 205.7 and 173.3, in the only two games all year that could’ve sent him home.',
      },
      {
        type: 'paragraph',
        text: 'He did it with a leak in the boat, too. His Vikings defense started Sunday night worth fifteen and ended it worth two, so he went to bed having watched a lead of nearly 34 turn into 20.8. Then he had to sit through Monday with nobody left to play and a computer telling him he’d lose. I said Jesse would hate watching somebody else drive. He got to watch somebody else drive into a pond.',
      },
      { type: 'heading', text: 'CONSOLATION, WHERE EVERYBODY PLAYED HARD FOR SOME REASON' },
      {
        type: 'paragraph',
        text: 'Tyler beat Mike by 4.1 on Travis Kelce’s Monday night, with 45.6 points left on his bench, which is The Bench Bum. A man who can win while leaving that much in the building is either very good or not paying attention, and he led the league in scoring and finished ninth, so I’m going with yes. Keshia beat Bree by 2.4 for The Photo Finish. Jay beat Colin by 15.2, one week too late for either of them. And Doug beat Justin by 31.0 with a lineup that left a tenth of a point on the table, so Doug gets The Mastermind and Justin gets both The Dumpster Fire and The Public Execution, for a season that had already been cremated.',
      },
      { type: 'heading', text: 'BRACKET WATCH' },
      {
        type: 'paragraph',
        text: 'Chenell against Jesse, the top seed against the third, the defending champion against the hottest team in the league. The final covers weeks 16 and 17 added together, so nobody wins anything this weekend. If one of you is up forty on Sunday night, you’re up forty, and that’s all you are. James and Evan play each other for third, and I’d ask them both to bring a quarterback.',
      },
      {
        type: 'paragraph',
        text: 'They’ve met once. In week 9, Chenell took a 19-point lead into Monday with DJ Moore still to play, and Jesse had Josh Allen in the same game. Jesse won by 2.1. It was the second win of the eight, and it’s the closest anybody’s come to stopping this thing since it started.',
      },
      {
        type: 'paragraph',
        text: 'Now they get to do it again on Christmas, when Buffalo plays in Denver with Allen on one roster and Moore on the other. Every touchdown between those two is worth six points to each of them, so Chenell will be sitting by the tree rooting for Josh Allen to throw exactly the right passes and no others. As the lineups stand this morning, six of Jesse’s ten starters play on Christmas Day. Somebody should warn the turkey.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Four came due. On Friday I said Jesse beats James. On Monday I said James beats Jesse. I bet both sides of the same semifinal within three days, so one of those was always going to be right, and I’d ask you not to be too impressed. Jesse goes in the win column. The other one, where Mahomes and the Chiefs defense clear 20.9 “comfortably,” goes in the bin. They got 12.5.',
      },
      {
        type: 'paragraph',
        text: 'I also said Evan beats Chenell, and he didn’t. And I said Kelce would get Tyler the 4.7 he needed, and he got 8.7, so my one clean call of the week was about a tight end in a game with no stakes. The year to date is 36 right, 32 wrong, 11 half-right and one void.',
      },
      {
        type: 'paragraph',
        text: 'Two are still open, and they’ve merged. In week 13 I said Chenell doesn’t win this title. In week 14 I said Jesse does. With two teams left that’s one bet with two receipts, so I’m either going to be right twice or wrong twice, and I’ve been in this business long enough to know which one the universe finds funnier.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'I’m standing on it. Jesse leads after week 16, and the second week is where he finishes it. Along the way, Allen throws Moore a touchdown on Christmas, and for about ten seconds both finalists celebrate the same play in two different houses before one of them does the math.',
      },
      {
        type: 'paragraph',
        text: 'James, Evan, leave your badges at the desk. James, take the long way out, you earned it. Evan, whichever door you were going to use, use the other one. Chenell and Jesse, the lab will be running through the holiday with a skeleton crew, and the skeleton has you both down as probable. Merry Christmas, subjects. Set your lineups by Thursday.',
      },
    ],
  },
  {
    slug: 'week-15-james-needs-twenty-point-nine-from-two-chiefs',
    series: 'miracles',
    week: 15,
    title: 'James Needs 20.9 From Two Chiefs To Reach The Final',
    summary:
      'Semifinal Monday. Jesse leads James by 20.8 and has nobody left. James has Patrick Mahomes and the Chiefs defense to come against a Patriots team on its backup quarterback. Chenell leads Evan by 7.3 with both rosters finished, and all seven players still to play in this league are in one game at Arrowhead.',
    publishedAt: '2026-12-21',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-15-miracles.jpg',
    coverAlt:
      'Two figures in silhouette sit hunched side by side on a ledge high above an empty, fog-filled stadium, looking down at a floodlit field with nobody on it.',
    predictions: [
      {
        id: 'james-beats-jesse-on-monday',
        claim: 'Mahomes and the Chiefs defense clear 20.9 between them, and James beats Jesse to reach the final against Chenell.',
        verdict: 'wrong',
        resolvedWeek: 15,
        resolution: 'Mahomes and the Chiefs defense got 12.5 between them, not 20.9. Jesse won by 8.4. I had picked Jesse three days earlier and talked myself out of it.',
      },
      {
        id: 'kelce-flips-tyler',
        claim: 'Travis Kelce gets Tyler the 4.7 he needs to pass Mike, in a consolation game where it buys him nothing.',
        verdict: 'correct',
        resolvedWeek: 15,
        resolution: 'Kelce scored 8.7 and Tyler beat Mike by 4.1.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Seven players in this entire league have yet to take a snap this week, and all seven of them are going to be standing in the same building tonight. Six of them are Kansas City Chiefs. The seventh is Romeo Doubs, who’s wandered in from the other sideline like a man who got the wrong address for the party and is too polite to leave.',
      },
      {
        type: 'paragraph',
        text: 'Those seven players hold five matchups between them. Four are consolation games, which means that by about eleven o’clock Eastern a great deal of football is going to have decided nothing whatsoever. The fifth is a semifinal. It belongs to James, he’s losing it by 20.8, and the only two things on earth that can fix that are Patrick Mahomes and the people who line up across from Patrick Mahomes in practice.',
      },
      {
        type: 'paragraph',
        text: 'Patriots at Chiefs, 8:15 Eastern at Arrowhead, on ESPN and ABC. Kansas City is 9-4, home for the first time in a month and coming off a 30-20 loss to Cincinnati. New England is 7-6, scrapping for a playoff place, and doing it with Tommy DeVito at quarterback, because Drake Maye is out with a fibula injury. Mahomes carries a Grade 1 hamstring strain out of that Bengals game, has no designation for tonight, and Andy Reid expects him to be a full go. Every instrument in this lab’s medical wing came out of a toy doctor kit, so that’s as far as my opinion goes.',
      },
      {
        type: 'paragraph',
        text: 'Kansas City is favored by about ten and a half. The total opened at 45.5 and has slid into the thirties, which is the betting market’s way of saying it has watched the Patriots’ depth chart and would like to lie down.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized part, which I resent. Two rows decide anything, four are here for the company, and every number below is a thing that’s still happening.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Mr. Anderson', topScore: 173.3, bottom: 'Soft Tissue Issues', bottomScore: 152.5, note: 'Semifinal. Jesse has nobody. James has Patrick Mahomes and the Chiefs D/ST.' },
          { top: 'Da Reigning Champ', topScore: 120.5, bottom: 'Burrow My Burden', bottomScore: 113.2, note: 'Semifinal. Nobody left on either side.' },
          { top: 'PKM Playmakers', topScore: 116.5, bottom: 'Tyler’s Talented Team', bottomScore: 111.9, note: 'Consolation. Tyler has Travis Kelce.' },
          { top: 'Dad Bod', topScore: 115.3, bottom: 'Nix Pix a Puka Six', bottomScore: 95.8, note: 'Consolation. Colin has Romeo Doubs.' },
          { top: 'All Bark, All Bite', topScore: 115.6, bottom: 'Bree’s Badass Boys', bottomScore: 88.9, note: 'Consolation. Bree has Kenneth Walker III.' },
          { top: 'Nobody Knows', topScore: 114.1, bottom: 'Substation Superstars', bottomScore: 80.3, note: 'Consolation. Justin has Josh Downs and Rashee Rice.' },
        ],
      },
      { type: 'heading', text: 'THE MIRACLE: James Needs 20.9 From Patrick Mahomes And The Chiefs Defense' },
      {
        type: 'paragraph',
        text: 'Jesse leads James 173.3 to 152.5, and Jesse is finished. Every man on his roster has played, and that 173.3 is now a wall: it can’t grow, it can’t shrink, it can only be climbed. James has Mahomes, projected 22.6, and the Chiefs defense, projected 10.3, and ESPN adds those together and has him winning by 12.0.',
      },
      {
        type: 'paragraph',
        text: 'The number that actually matters is smaller and a lot meaner. James needs 20.9 from the two of them, combined. Not 20.8. Christian McCaffrey’s 24.7 from Thursday night is already sitting inside that 152.5, and it’s the head start I said on Friday would not be enough, which is a sentence I’m starting to regret before the sun has fully come up.',
      },
      {
        type: 'paragraph',
        text: 'Here’s why I like James’s side of it, and I say this as the man who picked against him in print three days ago. Both of his players want the exact same evening. Mahomes wants Kansas City to score, the defense wants New England not to, and against a backup quarterback in a game the Chiefs are favored by double digits, those aren’t two wishes, they’re one. It is the precise opposite of last Monday, when Jay needed one Steeler to beat another Steeler and spent the night rooting against himself on alternate possessions.',
      },
      {
        type: 'paragraph',
        text: 'And here’s why Jesse is still allowed to watch with the lights on. The one script that ruins James is a cold, ugly, grinding game where Mahomes keeps handing the ball to people in the wrong color jersey. Against Cincinnati he threw two interceptions and Kansas City scored twenty. Do that again, let DeVito string together a couple of long drives, and suddenly a 20.9 that looked like a formality at breakfast is a genuine medical event by the fourth quarter. Every pick costs one of James’s players points, and a short field off it costs the other one too. That’s the whole of Jesse’s case, and he’d like it to happen early.',
      },
      {
        type: 'paragraph',
        text: 'Now, the character read, because I’ve been thinking about it in the car. Jesse was 2-5 at Halloween and has not lost since. He put up 173.3 in a semifinal and he’s still projected to lose it, because he’s walked into the one room in the building where the other guy gets to bat last. Jesse has spent seven weeks running people over. Tonight he gets to sit in the passenger seat and watch somebody else drive, and I suspect it’s the first time since October he’s been asked to.',
      },
      {
        type: 'paragraph',
        text: 'James is the opposite animal. He won The Mastermind in week 2 with a perfect lineup and The Socialist last week for sitting down evenly, and he’s built his entire semifinal around the most reliable quarterback of his generation and the defense that practices against him every Wednesday. That isn’t a lineup. That is a pension plan. The only question tonight is whether the pension pays out on a Monday.',
      },
      { type: 'heading', text: 'THE ONE WITH NOBODY LEFT: Chenell Leads Evan By 7.3' },
      {
        type: 'paragraph',
        text: 'Chenell leads Evan 120.5 to 113.2, and neither of them has a player left to send out. There’s no miracle available here, because a miracle needs somebody to perform it and both rosters have showered and gone home. Short of a stat correction, the only thing standing between the defending champion and the final is the paperwork, and the paperwork gets processed on Tuesday.',
      },
      {
        type: 'paragraph',
        text: 'On Friday I said Evan would beat her. I’d like some credit for being wrong about that live, in front of all of you, a full day before the ledger makes me. Evan put 181.3 on Chenell in week 8 and was asked only to do something in that neighborhood again. He’s 7.3 short with nothing left to throw at it, which, for a man whose last outing was a seminar on leaving points in the car, is at least a fresh way to fall short.',
      },
      {
        type: 'paragraph',
        text: 'Chenell spends tonight finding out who she gets. The final runs across weeks 16 and 17, so whoever survives Arrowhead, nobody is getting fitted for a ring on Sunday.',
      },
      { type: 'heading', text: 'THE CONSOLATION LADDER, IN ONE BREATH' },
      {
        type: 'paragraph',
        text: 'Four more games run through Arrowhead tonight and decide nothing at all. Tyler needs 4.7 from Travis Kelce to pass Mike, Bree needs 26.8 from Kenneth Walker III to pass Keshia, Justin needs 33.9 from Josh Downs and Rashee Rice to pass Doug, and Colin needs 19.5 from Romeo Doubs, the only Patriot left anywhere in the experiment, to pass Jay.',
      },
      { type: 'heading', text: 'ON THE RECORD' },
      {
        type: 'paragraph',
        text: 'Calls, loud, so Tuesday has something to collect. Mahomes and the Chiefs defense clear 20.9 between them, comfortably, and James beats Jesse to reach the final against Chenell. That kills Friday’s pick outright and probably wounds the one where Jesse wins the title, and I’m making it anyway, because the alternative is pretending I believe a backup quarterback wins a rock fight at Arrowhead in December.',
      },
      {
        type: 'paragraph',
        text: 'And Kelce gets Tyler his 4.7. Tyler has scored more points than anybody in this league and finished ninth, and the universe owes him one small, completely meaningless favor before the year is out.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15 Eastern. James, root for touchdowns and turnovers, ideally from the same team. Jesse, you’ve done everything a man can do with a roster, and now you get to find out whether it was enough from somebody else’s quarterback. Chenell, put the kettle on. The lab reopens Tuesday with two teams left, a final that takes two Sundays, and at least one of my predictions in the biohazard bin.',
      },
    ],
  },
  {
    slug: '2026-season-autopsy',
    series: 'feature',
    week: 15,
    weekLabel: 'Weeks 1–13',
    title: 'The Autopsy: Mike Went 46-97 Against This League And Finished Seventh',
    summary:
      'Thirteen weeks, twelve drafts, 180 picks and 1,560 starting-lineup decisions, run back through the lab. Who actually drafted well, who managed well, who was carried by a schedule, and who got robbed by one. The strongest draft in the league finished ninth. The weakest is in the semifinal.',
    publishedAt: '2026-12-18',
    published: true,
    author: BURNER,
    coverImage: '/recaps/season-autopsy.jpg',
    coverAlt:
      'A single unmarked football helmet on a stainless steel examination table under one hard overhead lamp, deep in a concrete stadium tunnel, with an empty floodlit field blown out to white glare far behind it.',
    predictions: [
      {
        id: 'james-outmanages-jesse-semifinal',
        claim:
          'James starts a higher share of his optimal lineup than Jesse does in the week 15 semifinal, and it is not enough to save him.',
      },
      {
        id: 'tyler-hoards-quarterbacks-again',
        claim:
          'Tyler drafts four or more quarterbacks again next August, everybody lets him, and he leads the league in scoring again.',
      },
      {
        id: 'justin-makes-ten-moves',
        claim:
          'Justin makes more than ten roster moves next season, double his entire 2026 output, and it is still the fewest in the league.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. I want to open with a number that should not be possible. Across thirteen weeks I measured Mike’s score against every other score posted in this league, one hundred and forty-three separate comparisons, every week against all eleven of you, and his team lost ninety-seven of them. He beat the field thirty-two percent of the time. In a twelve-team league that is the scoring profile of a four-win team, and Mike won seven.',
      },
      {
        type: 'paragraph',
        text: 'He also missed the playoffs, which is the part I cannot get past. The single most fortunate manager in this league got exactly as far as its single most robbed one, which is to say nowhere, and somewhere between those two facts sits everything I have to tell you about the season you just finished playing. The standings table lied to every one of you. I have spent four days with the transcript.',
      },
      { type: 'heading', text: 'FIRST, THE METHOD, BECAUSE YOU WILL ALL WANT TO ARGUE WITH IT' },
      {
        type: 'paragraph',
        text: 'Three instruments, and I will tell you exactly what each one does so that when it says something unflattering about you, you can direct your complaint precisely. Everything below comes out of these and nothing below was estimated, projected or felt.',
      },
      {
        type: 'paragraph',
        text: 'The first is the all-play record. Instead of asking whether you beat the one opponent the schedule handed you, it asks how many of the other eleven teams your score would have beaten that week, and adds it up over the season. It is not a simulation. It is a complete count of games that have already happened, which is the only kind of number I am allowed to publish.',
      },
      {
        type: 'paragraph',
        text: 'The second is draft return: how many points each of your own draft picks scored, in your own starting lineup, while they were still yours. Those three conditions are doing real work. Points a player scored after you dropped him are not a return on your draft, they are a receipt, and I have those filed separately under a heading you are not going to enjoy.',
      },
      {
        type: 'paragraph',
        text: 'The third is lineup efficiency. Every week, for every one of you, I solved the best legal lineup your roster could have started and compared it to the one you actually submitted. One bad Saturday night is noise. Thirteen of them is a personality, and it is the only measurement in this entire report that is purely, nakedly about you. It does not care who you drafted or who you played. It cares what you did with what you already owned.',
      },
      { type: 'heading', text: 'THE DRAFT WAS A QUARTERBACK MARKET AND HALF OF YOU WERE SHOPPING FOR RUNNING BACKS' },
      {
        type: 'paragraph',
        text: 'Here is the most consequential thing that happened in August, and it happened before most of you had settled into your chairs. This is a superflex league. Twenty-one of the first sixty picks were quarterbacks, six of them in the first round alone, and the people who understood what that meant spent the next four months quietly taking money out of the rest of your pockets.',
      },
      {
        type: 'stat',
        label: 'The six biggest draft-day returns in the entire league',
        value: 'All quarterbacks. All taken in rounds two through five.',
        note: 'Joe Burrow (13) 354.6 · Dak Prescott (28) 336.1 · C.J. Stroud (44) 296.3 · Patrick Mahomes (40) 272.7 · Jared Goff (42) 270.3 · Jordan Love (51) 256.9',
      },
      {
        type: 'paragraph',
        text: 'Read that strip again, because it is the whole draft. Not one of those six men went in the first round. Burrow at thirteen returned more points to Evan than any player returned to anybody, and Dak at twenty-eight returned more to Chenell than Lamar Jackson, Jalen Hurts, Jayden Daniels and Puka Nacua managed between them. The first round of this draft was six quarterbacks, and the fourth round was better.',
      },
      {
        type: 'paragraph',
        text: 'I have been trying to find a kind way to put the first round and I am going to stop trying. Lamar Jackson went fourth overall and returned 92.1 points in Chenell’s lineup. Josh Allen went first and returned 303.9 in Jesse’s. That is the same position, seven picks apart, and one of them was more than three times the other. Chenell then won the number one seed anyway, which tells you how little the first round decided and how much the next four did.',
      },
      { type: 'heading', text: 'THE STRONGEST DRAFT IN THIS LEAGUE FINISHED NINTH' },
      {
        type: 'paragraph',
        text: 'Tyler. It was Tyler, by a margin, and he finished ninth, and I am going to need you all to sit with that for a moment before I explain it.',
      },
      {
        type: 'paragraph',
        text: 'His own draft picks scored 1,618.8 points in his own starting lineup. Nobody else cleared 1,610, and more tellingly, 89.6 percent of everything his team started all season came from men he personally selected in August. He made twenty roster moves all year, the third-fewest in the league, and finished with more points than anybody. He did not need the waiver wire. He had already been to the store.',
      },
      {
        type: 'paragraph',
        text: 'The mechanism is almost rude in its simplicity. Tyler took Jared Goff at pick 42 when the market had him at 136, Sam Darnold at 55 when the market had him at 162, Bryce Young at 103 and Aaron Rodgers at 114. Four quarterbacks after round three, in a superflex league, while the rest of you were arguing about the third-best tight end. Goff returned 270.3 and Young returned 223.6, and between them those two picks outscored nine managers’ entire first two rounds.',
      },
      {
        type: 'paragraph',
        text: 'And he finished ninth. He led the league in points scored, he led it against the field at 93-50, and he finished six and seven, watching the postseason from a consolation bracket. We will come back to that, at length, with a heading I have already written.',
      },
      { type: 'heading', text: 'THE WEAKEST DRAFT IN THIS LEAGUE IS PLAYING IN THE SEMIFINAL' },
      {
        type: 'paragraph',
        text: 'James’s own draft picks scored 844.2 points in his own lineup. That is 47.7 percent of his season. Less than half of the second seed’s points came from men he drafted, which means that for the majority of this campaign, James has been starting a team he assembled after the fact, out of parts other people threw away.',
      },
      {
        type: 'paragraph',
        text: 'Fifty-two acquisitions. Fifty-two drops. Forty-two different players occupied his ten starting slots across thirteen weeks, which is the most churn anybody put a lineup through by a distance — Jesse, at the other end, used twenty-one. James ran a waiver claim the way other people run a nervous habit, and Michael Penix, Braelon Allen and Emmett Johnson all walked in off the street and scored him seventy points or more.',
      },
      {
        type: 'paragraph',
        text: 'So is that the worst draft in the league or the best management of one? Both, and the honest answer is that the second thing is a response to the first. He also posted the highest single score anybody managed all season, 226.40 in week 10, with a lineup that was by then substantially his own invention rather than his own draft. I am obliged to report that he was right about all of it.',
      },
      { type: 'heading', text: 'THE TRADE THAT BUILT TWO DIFFERENT TEAMS' },
      {
        type: 'paragraph',
        text: 'On September 4, before a single snap of the season, James sent Brock Purdy and MarShawn Lloyd to Justin for Trevor Lawrence and Rome Odunze. I want to be careful here because this is the rarest thing in fantasy football and I do not want to spoil it with a joke: that trade was fair. Genuinely, boringly, almost suspiciously fair.',
      },
      {
        type: 'stat',
        label: 'The September 4 trade, settled over a full regular season',
        value: 'Purdy 283.2 for Justin · Lawrence 267.7 for James',
        note: 'A difference of 15.5 points over an entire season. Justin dropped MarShawn Lloyd in week 4.',
      },
      {
        type: 'paragraph',
        text: 'Fifteen and a half points, over an entire regular season, between two quarterbacks who swapped buildings before kickoff. Both managers got a top-three scorer. Both of them needed it. And the delicious part, which neither of them can have planned, is that Justin’s single best player all season was a man James drafted, and James’s second-best was a man Justin drafted. You two have been wearing each other’s clothes since Labor Day.',
      },
      {
        type: 'paragraph',
        text: 'James then went back for seconds. Brock Bowers was Justin’s fourth-round pick, started three weeks, got dropped, and scored 102.2 points in James’s lineup afterward. At some point this stops being a transaction log and starts being a farming operation.',
      },
      { type: 'heading', text: 'BREE REACHED FOR EVERY SINGLE THING AND NEARLY GOT AWAY WITH IT' },
      {
        type: 'paragraph',
        text: 'I need to introduce one more number, the reach, and I need to be precise about which direction it points because I had it backward for about an hour and it would have produced the exact opposite of the truth. A high average draft position means a late pick. Taking a man the market values at 165 with pick 44 means taking him a hundred and twenty-one slots early. That is not a bargain. That is impatience that happened to be correct.',
      },
      {
        type: 'paragraph',
        text: 'Bree reached 370 slots in aggregate, more than double anybody else in this league. She took Eddy Pineiro sixty-four picks early. She took a Baltimore defense forty-two picks early and a running back named Mike Washington Jr. sixty-three picks early. Jesse and Jay, at the other end of the dial, both finished net negative, which is the signature of people who sat still and let the board come to them.',
      },
      {
        type: 'paragraph',
        text: 'And the most profitable reach in the recorded history of this league is hers. C.J. Stroud, pick 44, a hundred and twenty-one slots before the market would have touched him, 296.3 points. She needed every one of them, because her first two picks returned 66.5 and 10.4. Jalen Hurts was on her roster for six weeks and A.J. Brown was on it for fifteen without ever really being on it. Several state authorities would prefer I left the reasons alone, and this week I am inclined to agree with them.',
      },
      {
        type: 'paragraph',
        text: 'Here is the recognition, and it is sincere. Bree got 76.9 points from the first two picks of her draft and finished 7-6, one tiebreaker away from the postseason, on the back of a fourth-round quarterback and a fifteenth-round one. Kirk Cousins, pick 173, scored her 210.8. Nobody in this league had less to work with at the top of a roster and nobody squeezed harder.',
      },
      { type: 'heading', text: 'KESHIA DRAFTED EVAN’S PLAYOFF TEAM' },
      {
        type: 'paragraph',
        text: 'This is my favorite finding in the entire report and I have been saving it. Keshia’s draft picks scored 495.4 points for other managers this season. The vast bulk of that went to one address.',
      },
      {
        type: 'stat',
        label: 'Players Keshia drafted, then started in Evan’s lineup',
        value: '344.3 points',
        note: 'Geno Smith 134.7 · Tony Pollard 123.6 · Steelers D/ST 86.0',
      },
      {
        type: 'paragraph',
        text: 'Geno Smith is the one that stings. Keshia took him at pick 118, then sat him on her bench for four weeks while he scored 9.3, 17.6, 32.0 and 10.8 points in a league where quarterbacks are the entire currency. Evan picked him up in week 5 and started him eight straight weeks. She did the scouting, filed the report, and then left it in a drawer for a man two seeds above her to come and read.',
      },
      {
        type: 'paragraph',
        text: 'Evan, for his part, got 57.4 percent of his starting points from his own draft, the second-lowest share in the league, and reached the semifinal. He made forty-nine roster moves. There are two ways to build a fantasy team in this league and both of them are now in the final four, which I find genuinely annoying as a man who wanted this report to have a thesis.',
      },
      { type: 'heading', text: 'WHO ACTUALLY MANAGED THEIR TEAM: THE LINEUP LEDGER' },
      {
        type: 'paragraph',
        text: 'Now the measurement nobody can blame on anything. For each of you, every week, the best legal lineup your roster could have started, against the one you submitted. No injuries in this number, no schedule, no draft. Just a man at a laptop on a Saturday night, deciding.',
      },
      {
        type: 'stat',
        label: 'Season-long lineup efficiency, weeks 1 to 13',
        value: 'James 94.3% · Chenell 94.2% · Evan 93.5%',
        note: 'And at the bottom: Mike 86.7%, Justin 82.8%. Justin left 274.9 points on his own bench — more than two full winning scores.',
      },
      {
        type: 'paragraph',
        text: 'James first, by a tenth of a percent, and I want it on the record that I ran this three times. The man with the worst draft in the league also made the best use of what he had, every week, for thirteen straight weeks, and I checked it again specifically because I did not like how neat it was. It held. He optimized a roster he was rebuilding while he optimized it, and that is a harder trick than any of the rest of you attempted.',
      },
      {
        type: 'paragraph',
        text: 'Chenell is a tenth behind him and she has a better excuse for every tenth, because she was doing it on top of the league’s best record. The top seed left 110.7 points on her bench all season. Tyler left 209.2 and Jesse left 221.5. There is a version of this league where Chenell’s discipline is the most boring quality in it, and then you look at what it bought her, and it is the only quality that mattered.',
      },
      {
        type: 'paragraph',
        text: 'Then there is Justin, who made five roster moves all season. Five. Not five a week, five in total, from September to December, while James made fifty-two. He started twenty-two different players across one hundred and thirty starting slots and left 274.9 points on his own bench, the most in the league by sixty-one, and won four Bench Bum awards doing it. Justin did not manage this team. He observed it.',
      },
      { type: 'heading', text: 'THE WORST FOUR MINUTES ANYBODY SPENT ON A LINEUP ALL YEAR' },
      {
        type: 'paragraph',
        text: 'Week 10, Jesse. He benched George Pickens for 38.0, Blake Corum for 19.4, Stefon Diggs for 17.3 and DK Metcalf for 14.4, and in their place he started Zach Charbonnet for 9.4, Daniel Jones for 9.2, Christian Watson for 5.2 and Chris Olave for 4.5. Sixty point eight points, sitting in a chair, watching.',
      },
      {
        type: 'paragraph',
        text: 'That is the largest single-week gap anybody produced in 2026 and it is sixteen points clear of second place. It is also, and I say this with affection, entirely in character: Jesse drafted the best roster in this league, kept 183 of a possible 195 player-weeks of it, touched the waiver wire eleven times all season and then finished tenth in using any of it. He built a Ferrari in August and has spent four months driving it to the end of the driveway.',
      },
      {
        type: 'paragraph',
        text: 'Tyler is second on the list, week 8, minus 44.1, and Justin is third, week 9, minus 43.2, with Brock Purdy posting 30.3 from the bench in a week Justin started two men who scored zero. Colin’s week 2 deserves an honorable mention for the specific horror of starting Puka Nacua, Nico Collins and Zay Flowers for a combined 0.0 while Stefon Diggs sat on 19.2. Three wide receivers. No points at all. Somewhere a projection model is still apologizing.',
      },
      { type: 'heading', text: 'THE FRAUD' },
      {
        type: 'paragraph',
        text: 'Back to Mike, and I have been looking forward to this since the first paragraph. Forty-six and ninety-seven. He faced the full field one hundred and forty-three times and beat it forty-six times, the second-worst mark in a league that contains a three-win team. His scoring earned him 4.18 wins. He banked seven.',
      },
      {
        type: 'stat',
        label: 'Mike, 2026',
        value: '7-6, with the scoring profile of a 4-9 team',
        note: '1,389.14 points scored, eleventh of twelve. All-play 46-97. Luck differential +2.82 wins, the largest in the league.',
      },
      {
        type: 'paragraph',
        text: 'Nearly three wins handed to him by nothing but the order of a schedule drawn up in August. He won three Dumpster Fire awards, for the lowest score in the league, and posted the two worst scores anybody posted all year, 55.42 in week 2 and 62.32 in week 10. He was, by a comfortable distance, the most fortunate man in North America for thirteen consecutive weeks.',
      },
      {
        type: 'paragraph',
        text: 'And it did not work. Seventh seed. One place outside the field, eliminated by a head-to-head tiebreaker inside a four-way logjam at 7-6, having spent three months being carried by a calendar that then declined to carry him the last six inches. There is no lesson in it. The universe took a run at being funny and landed it.',
      },
      {
        type: 'paragraph',
        text: 'Among the six who actually got in, incidentally, only Jay’s record meaningfully overstated him — plus one full win against his scoring, 77-66 against the field, eighth seed by the all-play reckoning and fourth by the real one. Everybody else in that bracket earned their seat or was shorted. Which brings me to the man who was shorted.',
      },
      { type: 'heading', text: 'THE ROBBERY' },
      {
        type: 'paragraph',
        text: 'Tyler scored 1,806.48 points, more than anybody in this league. He went 93-50 against the field, better than anybody in this league. His scoring entitled him to 8.45 wins. He got six, he placed ninth, and if you want one number for how badly 2026 treated a single manager, it is minus 2.45.',
      },
      {
        type: 'paragraph',
        text: 'Think about what that actually required. To score the most points in a twelve-team league and finish ninth, your schedule has to hand you the hot team almost every week for three months, which is precisely what happened and precisely what nobody can do anything about. He was the best scoring team in this league and the league’s structure simply declined to notice.',
      },
      {
        type: 'paragraph',
        text: 'He is not blameless and I would not insult him by pretending otherwise. He left 209.2 points on his bench, third-worst in the league, and his week 8 is the second-largest single-week crime in the file. Start those lineups correctly and he is in the playoffs with room to spare, which is the cruelest version of this: he had the points to absorb a brutal schedule, and he spent exactly enough of them on his own bench to not quite.',
      },
      {
        type: 'paragraph',
        text: 'The second robbery is quieter and belongs to Evan, who scored the second-most points in this league, went 89-54 against the field, matched Chenell’s all-play record exactly, and was seeded fifth. Minus 1.09. And Keshia, fourth-worst schedule luck in the league at minus 1.18, finished 4-9 while scoring more points than the sixth seed. She outscored Colin by 79.94 over the season and finished five games behind him.',
      },
      { type: 'heading', text: 'THE VERDICTS, WITH THE INSTRUMENT NAMED EACH TIME' },
      {
        type: 'paragraph',
        text: 'You asked who was best and worst at each of these things, so here they are, and in each case I am telling you which number produced the answer so you can argue with the number instead of with me.',
      },
      {
        type: 'stat',
        label: 'Strongest draft — draft return',
        value: 'Tyler',
        note: '1,618.8 points from his own picks in his own lineup, 89.6 percent of everything he started all season. Four quarterbacks taken after round three in a superflex league. That is not luck, that is somebody who read the rules.',
      },
      {
        type: 'stat',
        label: 'Weakest draft — draft return, with an asterisk',
        value: 'James on the number, Justin in practice',
        note: 'James returned 844.2 and Justin 817.1. But James gave Brock Purdy away in a fair trade before week 1, and Justin kept almost everything and finished last anyway on the fewest points in the league. That is a draft that failed while being held onto.',
      },
      {
        type: 'stat',
        label: 'Best in-season management — lineup efficiency',
        value: 'James, 94.3%',
        note: 'Fifty-two acquisitions, forty-two different starters, four Mastermind awards and three Waiver Wire Wizards. He turned the worst draft in this league into the second seed by refusing to accept it.',
      },
      {
        type: 'stat',
        label: 'Worst in-season management — lineup efficiency',
        value: 'Justin, 82.8%',
        note: '274.9 points left on his own bench and five roster moves in four months. Mike was 86.7 percent on the smallest point total in the league, which is its own kind of grim, but Justin had the material and left it in the box.',
      },
      {
        type: 'stat',
        label: 'Fraudulent playoff contender — luck differential',
        value: 'Nobody, which is the twist',
        note: 'The luckiest team in this league missed the playoffs. Mike’s +2.82 is the biggest schedule gift anybody received and it bought him seventh. Inside the field, Jay at +1.00 is the only seed scoring did not support, and Jay then lost his quarterfinal, so even that correction arrived on time.',
      },
      {
        type: 'stat',
        label: 'Cheated out of a playoff spot — all-play record',
        value: 'Tyler, and it is not close',
        note: 'Most points in the league, best all-play mark in the league, ninth place. Evan was shorted a seed and Keshia was shorted a season. Tyler was shorted the postseason itself.',
      },
      { type: 'heading', text: 'AND FOR WHAT IT IS WORTH, THE BRACKET IS NEARLY RIGHT' },
      {
        type: 'paragraph',
        text: 'Here is the thing I did not expect to find. Rank this league by all-play record, the measurement that strips the schedule out entirely, and the top five are Tyler, Chenell, Evan, Jesse and James. Four of those five are the four teams still playing. The bracket threw out the best one and then got everything else exactly correct.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Mr. Anderson', topScore: 205.72, bottom: 'Nix Pix a Puka Six', bottomScore: 108.42, note: 'Quarterfinal. Jesse by 97.30, which is the largest playoff margin this league has recorded.' },
          { top: 'Burrow My Burden', topScore: 135.22, bottom: 'Dad Bod', bottomScore: 114.92, note: 'Quarterfinal. Evan ends the season of a man who had been top four since October.' },
        ],
      },
      {
        type: 'paragraph',
        text: 'So the semifinals are Chenell against Evan and James against Jesse, which is the first seed against the second-best scoring team, and the best-managed roster against the best-drafted one still standing. If you had asked me in September to design a final four that would settle every argument in this report, I would have drawn this one and then been told it was too tidy.',
      },
      {
        type: 'paragraph',
        text: 'Chenell goes in with the most honest season anybody played: minus 0.09 on luck, which is the closest to zero in the league, and 94.2 percent efficiency behind it. Nothing about her top seed was given to her. She has been given, instead, absolutely nothing to complain about, which for a defending champion is a far worse fate and I intend to enjoy watching her try.',
      },
      { type: 'heading', text: 'THE INVOICE, AND THIS ONE COVERS THE WHOLE SEASON' },
      {
        type: 'paragraph',
        text: 'Every week I settle the bets I made the week before, and every week that is a small enough number to live with. An autopsy means adding them all up at once, which I had not done until Tuesday and will not be doing again.',
      },
      {
        type: 'stat',
        label: 'Dr. Bunsen Burner, 2026 forecasting record',
        value: '34 right, 30 wrong, 11 half-right, 1 void',
        note: 'Seventy-six calls settled across fifteen weeks. Counting the halves as halves, that is 52 percent.',
      },
      {
        type: 'paragraph',
        text: 'Fifty-two percent. I have spent four months building instruments of genuine precision, every one of them unit tested, and then personally forecast at the level of a coin somebody is flipping in another room. The void was week 4, when I confidently predicted that a kicker would not survive a week his team spent on bye.',
      },
      {
        type: 'paragraph',
        text: 'The one that actually hurts is narrower. Three separate times this season I have taken a defense over a man who catches footballs for a living, and three separate times the man who catches footballs has won. I would like it formally noted in this league’s records that I have learned nothing, and that I intend to do it again in September.',
      },
      {
        type: 'paragraph',
        text: 'The season is not over and the title is not decided, but the regular season is a closed book and this is what was in it. Twelve of you drafted. Four of you are still here. The man who scored the most points in this league is not among them, the man who drafted best is not among them, and the luckiest man in North America is watching from the consolation bracket with seven wins in his pocket and nothing to spend them on.',
      },
      {
        type: 'paragraph',
        text: 'File it under results, subjects. The experiment ran clean, the instruments agree with each other, and the findings are that most of you were worse than you think and two of you were considerably better. The lab is open late this month. Bring your own lineup.',
      },
    ],
  },
  {
    slug: 'week-14-jays-quarterback-won-and-jay-went-home',
    week: 14,
    title: 'Jay’s Quarterback Beat Evan’s Quarterback 41-18, And Evan Is In The Semifinals',
    summary:
      'Jesse has won seven straight since starting 2-5, and the seventh was a 205.7 that beat Colin by 97.3. Evan started the wrong running back in a playoff game, left 22.7 on his bench, and beat Jay by 20.3 anyway. Chenell and James come off their byes to find out that nobody soft is left.',
    publishedAt: '2026-12-18',
    published: true,
    coverImage: '/recaps/week-14.jpg',
    coverAlt:
      'Two football players in silhouette shake hands at midfield after a night game, one with his head bowed, as the last of the crowd leaves a nearly empty stadium.',
    author: BURNER,
    predictions: [
      {
        id: 'jesse-beats-james-semifinal',
        claim: 'Jesse beats James in the week 15 semifinal, even with Christian McCaffrey’s 24.7 from Thursday already on James’s side of the board.',
        verdict: 'correct',
        resolvedWeek: 15,
        resolution: 'Jesse won 173.3 to 164.9. I also bet the other side of it on Monday, so one of the two was always going to be right.',
      },
      {
        id: 'evan-beats-chenell-semifinal',
        claim: 'Evan beats Chenell in the week 15 semifinal and the fifth seed plays for the title.',
        verdict: 'wrong',
        resolvedWeek: 15,
        resolution: 'Chenell won 120.5 to 113.2, with 33.0 points of Fernando Mendoza on Evan’s bench.',
      },
      {
        id: 'jesse-wins-the-title',
        claim: 'Jesse wins the championship, from 2-5.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Jay Clouse got the best game of Justin Herbert’s season on the Sunday his own season ended. Herbert threw for three touchdowns, ran in a fourth, and handed Jay 39.6 points, the second-highest score any starter in this league produced all week. If you’d shown Jay that number the night before he’d have slept like a child.',
      },
      {
        type: 'paragraph',
        text: 'The quarterback on the other sideline belonged to Evan. Herbert beat that quarterback 41-18, in the same building, on the same afternoon, in a playoff game where Jay was playing Evan. Evan is in the semifinals. Jay is at home, and I’ve been trying to work out how to explain it to him without using the phrase “everybody else.”',
      },
      {
        type: 'paragraph',
        text: 'One housekeeping note before the bodies. This report is three days late, because the lab’s instruments spent Tuesday insisting that Chenell and James were still playing. They were on byes. The machine was waiting patiently for two games against nobody to finish, which, to be fair, is also how I spend most holidays. It’s fixed, and everything below is final.',
      },
      { type: 'heading', text: 'CHARGERS 41, RAIDERS 18 — Jay Won The Matchup Inside The Matchup' },
      {
        type: 'paragraph',
        text: 'Los Angeles fired its offensive coordinator, gave the headset to Shane Day, and scored touchdowns on its first three drives with him calling the plays. Herbert finished with 272 yards through the air and 57 on the ground, including a 70-yard touchdown to Quentin Johnston, for a team that is now 2-11 and apparently had this in a drawer since September.',
      },
      {
        type: 'paragraph',
        text: 'Evan’s man in that game was Fernando Mendoza, who returned 10.3 on a 22.1 projection. He had Shedeur Sanders on the bench with 17.7, and I’m not going to touch that one, because the projections leaned Mendoza and a reasonable person follows them. Remember that I was reasonable here. It doesn’t last.',
      },
      {
        type: 'paragraph',
        text: 'Colin, meanwhile, had spent a waiver claim on the Raiders defense and dropped Green Bay’s to make room. The logic was flawless: find the team facing an offense with one win. The offense with one win then scored 41, and Colin received two points and a lesson about small sample sizes.',
      },
      { type: 'heading', text: 'BILLS 40, PACKERS 37 — Josh Allen Came Back From Seventeen Down To Win A Game Jesse Had Already Won' },
      {
        type: 'paragraph',
        text: 'Buffalo trailed by 17 in the second half at Lambeau on Sunday night. Allen went 28 of 34 with four touchdown passes, then finished it himself on a one-yard sneak with 21 seconds left. That’s 44.1 points and The Prime Specimen, and it’s the kind of night a fantasy manager tells strangers about.',
      },
      {
        type: 'paragraph',
        text: 'Jesse did not need one yard of it. Take Allen, Christian Watson and Dalton Kincaid off his total and he’s sitting on 142.0 before kickoff, which already beats everything Colin scored all week. Allen staged one of the great comebacks of the year for a man who could have started an empty chair and gone to bed.',
      },
      {
        type: 'paragraph',
        text: 'Colin had a stake in that game too, and it’s worse. James Cook gave him 25.2, the best thing on his roster, and Tyler Bass gave him 2.0 from a team that put up forty. A kicker, on a forty-point offense, returned two. That’s like working the buffet and going home hungry.',
      },
      { type: 'heading', text: 'PANTHERS 52, SAINTS 35 — Jesse Had Money On Both Horses' },
      {
        type: 'paragraph',
        text: 'Carolina tied the franchise scoring record, and Chuba Hubbard carried it a career-high 31 times for 174 yards and three touchdowns. That’s 38.5 for Jesse and the running back crown. New Orleans threw for 327 yards trying to keep up, and Chris Olave turned his share of it into 24.1 points for, let me check the file, also Jesse.',
      },
      {
        type: 'paragraph',
        text: 'So there was a shootout, and he owned the gun at each end. Tyler got 36.2 from Bryce Young’s four touchdown passes, in a bracket that doesn’t count, and Evan got eight-tenths of a point from Audric Estime, whose team scored 35. We’ll be coming back to Audric Estime.',
      },
      { type: 'heading', text: 'COLTS 27, EAGLES 0 — One Shutout, Three Victims' },
      {
        type: 'paragraph',
        text: 'Philadelphia hadn’t been shut out since 2017. Anthony Richardson threw a career-high three touchdowns, and Joe Milton completed ten passes for 69 yards before Tanner McKee was sent in to finish the paperwork.',
      },
      {
        type: 'paragraph',
        text: 'Milton was Colin’s second quarterback, for 3.0 points against a 21.0 projection. Keshia had Richardson for 32.5 and Saquon Barkley for 5.6, which is what it feels like to win an argument with yourself. And DeVonta Smith was targeted four times and caught none of them for Chenell, on the one Sunday of the entire year when a zero in her lineup cost her absolutely nothing. The top seed gets a week off and even her disasters take it with her.',
      },
      { type: 'heading', text: 'THE BRACKET' },
      {
        type: 'paragraph',
        text: 'Seven rows went on the board this week and two of them were playoff games. Here are the two. Neither was close, and the one that was closer was decided by twenty.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Mr. Anderson', topScore: 205.7, bottom: 'Nix Pix a Puka Six', bottomScore: 108.4, note: 'Jesse advances. Plays James, the second seed.' },
          { top: 'Burrow My Burden', topScore: 135.2, bottom: 'Dad Bod', bottomScore: 114.9, note: 'Evan advances. Plays Chenell, the top seed.' },
        ],
      },
      { type: 'heading', text: 'Evan Tried To Give It Away And Nobody Would Take It' },
      {
        type: 'paragraph',
        text: 'Let’s go back to Audric Estime. Evan added two free-agent running backs last week. One was Estime, projected 6.7. The other was Raheim Sanders, projected 8.2, who was filling in for Quinshon Judkins in Cleveland against an Atlanta team that had just lost again. Evan signed Sanders on Saturday night, with the whole evening to look at the two numbers side by side, and started the smaller one.',
      },
      {
        type: 'paragraph',
        text: 'Sanders ran for a career-high 107 yards and two touchdowns. He scored 22.7 points, and Evan’s bench enjoyed every one of them. Estime scored 0.8. That single choice was worth 21.9 points in a playoff game he won by 20.3, so if the rest of Sunday had gone the other way, I’d be writing eleven hundred words about it and Evan would be changing his number.',
      },
      {
        type: 'paragraph',
        text: 'It didn’t go the other way, because of Jaxon Smith-Njigba. Last week he gave Evan 4.2. This week Seattle beat the Giants 38-10 and he caught seven for 171 yards and three touchdowns, one of them from 89 yards out, with all three scores coming after halftime. He cleared his projection by 22.0, which almost exactly covers the Estime decision. The universe doesn’t usually issue refunds that precise.',
      },
      {
        type: 'paragraph',
        text: 'And here’s the character read, because I’ve got the evidence now. Evan collected six awards this week: The Photo Finish, The Cat Burglar, Nostradamus, The One Man Army, The Control Group and The Waiver Wire Wizard. That last one is for Raheim Sanders. He won a trophy for finding a player he then refused to use. Evan is the guy who brings an incredible bottle to the party, leaves it in the car, tells everyone about it, and somehow gets invited back.',
      },
      { type: 'heading', text: 'Jay Made Fourteen Moves And The Wind Finally Changed' },
      {
        type: 'paragraph',
        text: 'All season I’ve called Jay a weather vane who’d worked out that the wind only blew his way. He clinched by losing. He posted the worst score in the league and kept his seat. This week he did something I hadn’t seen from him, which was try. Fourteen roster moves, more than anybody, and The Galaxy Brain for his trouble.',
      },
      {
        type: 'paragraph',
        text: 'He was short-handed, and I’ll say so. CeeDee Lamb was on bye. Jahmyr Gibbs, who leads the NFL in rushing, sat out with a right ankle sprain. My medical badge is laminated and says VISITOR, so I’ll leave that chart where I found it.',
      },
      {
        type: 'paragraph',
        text: 'What was left around Herbert was thin. Nobody else on that roster reached sixteen points, and Tee Higgins gave him 6.1 while Pat Bryant, one of the fourteen moves, put up 15.9 on the bench. It came down to Monday in the rain, with Pat Freiermuth needing to outscore the Steelers defense by more than 23.5. He outscored it by 3.2. I’d like to note that this is technically progress.',
      },
      {
        type: 'paragraph',
        text: 'Jay finishes as the fourth seed with The Bad Beat and three straight losses to close the year. He went 8-2 from week 2 through week 11, and that’s a real season whatever I’ve said about it. It just ended the way he’d lived it, standing perfectly still while something large went past.',
      },
      { type: 'heading', text: 'Jesse Was 2-5. Read That Again, Colin.' },
      {
        type: 'paragraph',
        text: 'On the last Sunday in October, Jesse had lost five in a row. He was two wins into a season that had started with a 197, and I had more or less filed him under cautionary tales. He hasn’t lost since. That’s seven straight, and the seventh was 205.7, the third-highest score anybody has posted all year, in the first game of his season that could’ve ended it.',
      },
      {
        type: 'paragraph',
        text: 'The margin was 97.3, the second-largest of the season, and it made Colin The Public Execution. Colin was also The Bench Bum, with 36.2 left sitting there, most of it belonging to Jacoby Brissett, who scored 28.5 in a one-point Ravens loss while Milton was getting shut out. On the projections that was the right call by a touchdown. It wouldn’t have mattered anyway. Give Colin all 36.2 back and he loses by 61.',
      },
      {
        type: 'paragraph',
        text: 'That’s the part I’d find hardest to live with. There’s no version of this where Colin sets a better lineup and wins. He played Jesse three times this year and lost by 58.9, 38.7 and 97.3. At some point that stops being a rivalry and starts being a standing appointment.',
      },
      { type: 'heading', text: 'CONSOLATION, WHERE TYLER IS STILL THE BEST TEAM IN A LEAGUE HE’S NOT PLAYING IN' },
      {
        type: 'paragraph',
        text: 'Tyler scored 191.4 in a game that decides nothing. It beats every total on the board except Jesse’s, it was built with Sam Darnold’s 39.4 rotting on his bench, and it belongs to the points leader who finished ninth. He beat Doug by 77.4 after trailing by 26.5, Keshia beat Justin by 38.7, and Mike beat Bree 137.0 to 82.3 with a lineup that left one single point on the table, which is The Mastermind. Cade Otton, whom Mike picked up this week, caught the touchdown that beat Baltimore on the final play of the game. Bree took The Dumpster Fire. She’s allowed. The season’s over, and the dumpster was already paid for through January.',
      },
      { type: 'heading', text: 'BRACKET WATCH' },
      {
        type: 'paragraph',
        text: 'Four left. Chenell plays Evan and James plays Jesse, and the winners meet across weeks 16 and 17 in a final that takes two Sundays to decide, so please nobody get a tattoo after the first one.',
      },
      {
        type: 'paragraph',
        text: 'Chenell has had a week to think, and the thing to think about is week 8, when Evan put 181.3 on her and won by 77.1. She’s the defending champion and the top seed, and she’s been handed the one opponent in the field who’s already done something unspeakable to her. Evan needs only to repeat the performance, or failing that, to start the correct running back.',
      },
      {
        type: 'paragraph',
        text: 'James has the harder side. He also has The Socialist, for getting just 15.9 points of daylight between his best starter and his worst during a week when he didn’t have a game, which makes him the first person in this league to win an award for how he sat down. Jesse beat him 126.5 to 111.7 in week 11. That was win number four of the seven.',
      },
      {
        type: 'paragraph',
        text: 'In fairness, because I’m late and you can all read a scoreboard: James has already started. Christian McCaffrey gave him 24.7 on Thursday night and Jesse hasn’t had a player take the field. So I’m making this call with one card face up, and I’m making it against the card.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Five came due. One was right: Evan beat Jay, called in the last recap, and I’d like it framed.',
      },
      {
        type: 'paragraph',
        text: 'Three were half-right, which is how I describe being wrong at parties. Jesse did beat Colin, but I said by less than 38.7, because “nothing is ever that easy twice,” and it was two and a half times easier. Colin did not save himself with roster moves, but I said he’d make the most of anyone still alive, and Jay and Evan both lapped him. And Evan did reach Chenell on Monday night, except that I also put the Steelers defense over Freiermuth on the record, and Freiermuth won it 7.2 to 4.0.',
      },
      {
        type: 'paragraph',
        text: 'The last one was just wrong. Mason Rudolph did not clear 13.4. He got 8.8, on a team that lost 27-9 and never found the end zone. Chenell not winning the title is still open, and she’s still two wins from making me eat it.',
      },
      {
        type: 'paragraph',
        text: 'The year to date: 34 right, 30 wrong, 11 half-right and one void. I have now been given every possible chance to be better than a coin.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Three, and they’re all about the bracket, because the rest of you have suffered enough. Jesse beats James this week, McCaffrey’s head start and all. Evan beats Chenell, which would put a fifth seed in the final on the strength of a points tiebreak and a bottle he left in the car. And Jesse wins the whole thing. A man who was 2-5 at Halloween is going to be insufferable by New Year’s, and I want it on file that I saw it coming about nine weeks after I should have.',
      },
      {
        type: 'paragraph',
        text: 'Jay, Colin, hand in your goggles on the way out. You made it further than six other people did and you’ll be hearing from me all summer regardless. Chenell, James, the byes are over and the instruments can see you again. The lab is open Sunday, and this time I’ve checked that everybody in the experiment is actually in it.',
      },
    ],
  },
  {
    slug: 'week-14-jay-needs-freiermuth-to-beat-the-steelers-defense',
    series: 'miracles',
    week: 14,
    title: 'Jay Needs Pittsburgh’s Tight End To Beat Pittsburgh’s Defense By 23.5',
    summary:
      'Quarterfinal Monday, and only one bracket game is still breathing. Evan leads Jay 131.2 to 107.7, and each has exactly one Steeler left: Evan the Pittsburgh defense, Jay Pat Freiermuth. Jesse leads Colin by 97.3 with nobody left on either side. Chenell and James rest on their byes and wait to find out who they get.',
    publishedAt: '2026-12-14',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-14-miracles.jpg',
    coverAlt:
      'A lone figure in silhouette, seen from behind, stoops toward the turf of a rain-soaked, empty football field under two floodlights blazing through dense fog.',
    predictions: [
      {
        id: 'steelers-d-outscores-freiermuth',
        claim: 'The Steelers defense outscores Pat Freiermuth on Monday night, and Evan beats Jay to reach the semifinal against Chenell.',
        verdict: 'partial',
        resolvedWeek: 14,
        resolution: 'Evan beat Jay and drew Chenell, as called. Freiermuth outscored the Steelers defense 7.2 to 4.0, so the half about the actual football was the half I got wrong.',
      },
      {
        id: 'rudolph-clears-13-4',
        claim: 'Mason Rudolph clears his 13.4 projection for Mike, in a consolation game where it buys him nothing.',
        verdict: 'wrong',
        resolvedWeek: 14,
        resolution: 'Rudolph gave Mike 8.8. Pittsburgh did not score a touchdown.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. It’s playoff Monday, and for the first time since August most of you are watching football the way normal people do, with nothing riding on it but pride and a group chat. There are seven games on the board. Two of them decide anything, one of those two is effectively finished, and the other one comes down to whether a Pittsburgh tight end can outscore the Pittsburgh defense, two units that share a locker room, a team bus and, tonight, the entire future of Jay’s season.',
      },
      {
        type: 'paragraph',
        text: 'Steelers at Jaguars, 8:15 Eastern at EverBank Stadium, on ESPN and ABC. Both teams come in 8-4. Mason Rudolph makes his first road start of the year, 2-0 since Pittsburgh handed him the job, and Jacksonville is favored by about six. The total opened at 40.5 and has slid to 37.5 with rain in the forecast, which is a betting note most of you will skip and Jay is going to read like scripture.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized part. I’ve sorted it the way the bracket does, which means two rows that matter, three that don’t, and two managers who aren’t on it at all.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Mr. Anderson', topScore: 205.7, bottom: 'Nix Pix a Puka Six', bottomScore: 108.4, note: 'Quarterfinal. Nobody left on either side.' },
          { top: 'Burrow My Burden', topScore: 131.2, bottom: 'Dad Bod', bottomScore: 107.7, note: 'Quarterfinal. Evan has the Steelers D/ST. Jay has Pat Freiermuth.' },
          { top: 'Tyler’s Talented Team', topScore: 179.4, bottom: 'Nobody Knows', bottomScore: 114.0, note: 'Consolation. Tyler has the Jaguars D/ST. Doug has Brenton Strange.' },
          { top: 'PKM Playmakers', topScore: 128.1, bottom: 'Bree’s Badass Boys', bottomScore: 82.3, note: 'Consolation. Mike has Mason Rudolph. Bree has nobody.' },
          { top: 'All Bark, All Bite', topScore: 117.8, bottom: 'Substation Superstars', bottomScore: 106.3, note: 'Consolation. Keshia has Jaylen Warren and Jakobi Meyers. Justin has nobody.' },
        ],
      },
      {
        type: 'paragraph',
        text: 'Chenell and James aren’t on the board at all. They’re the top two seeds, they earned the week off, and they’re spending it the way you’d spend a week off if your employer made you sit in on your replacement’s interview. Chenell plays whoever survives tonight. James plays Jesse, which he’s known since Sunday night and has presumably been trying very hard not to think about.',
      },
      { type: 'heading', text: 'THE MIRACLE: Jay Needs Pittsburgh’s Tight End To Beat Pittsburgh’s Defense By 23.5' },
      {
        type: 'paragraph',
        text: 'Evan leads Jay 131.2 to 107.7. Each of them has one player left, and both players wear black and gold. Evan has the Steelers defense, projected 7.7. Jay has Pat Freiermuth, projected 5.2. ESPN has Evan holding by 26.0, and the arithmetic for Jay is beautifully simple: Freiermuth has to outscore the Steelers defense by more than 23.5. If the defense lands on its projection, that’s 31.2 from a tight end projected for 5.2, which is asking a man to do six times his job in the rain.',
      },
      {
        type: 'paragraph',
        text: 'Think about what Jay actually needs from that building tonight. Every point Jacksonville scores lowers his bar, and every ball Rudolph throws to Freiermuth chips away at the rest, so the perfect evening for Jay is the Steelers having the best and worst nights of their season at the same time, ideally on alternating possessions. He needs Pittsburgh’s offense to carve up a playoff-caliber defense while Pittsburgh’s defense waves Jacksonville through like a crossing guard on his last day. And Pittsburgh turns red-zone trips into touchdowns at the lowest rate in the NFL, which is the only statistic in this preview I’d describe as a personal attack on Jay.',
      },
      {
        type: 'paragraph',
        text: 'Evan, meanwhile, needs nothing at all. He needs Freiermuth to have a normal night, and he would like it noted that this same defense has done him favors before. On Black Friday it scored twice off Bo Nix, handed Evan 29.0 on an 8.5 projection, and did it against Colin, who owned the quarterback it was busy dismantling. That defense has already ended one Lab Rats week from Evan’s roster this season. Tonight he’s asking it to end a season.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the case for Jay, and I want to make it properly, because he’s earned it in the strangest possible way. For weeks I have called him a weather vane that has worked out the wind only ever blows his way. He clinched a playoff spot by losing. Last week he posted the worst score in the league and made the playoffs anyway. If anybody alive can get a tight end to thirty-one points in a Florida rainstorm, it is the man who has been rewarded for nothing since October, and that is the only reason this section has a heading.',
      },
      {
        type: 'paragraph',
        text: 'It isn’t enough. Last Tuesday I called Evan ending the season of a man who has been in the top four since October, and I’m standing on it. The Steelers defense outscores Freiermuth, Evan holds, and the fifth seed, the one who got in on a points tiebreak while 1-3 against the three teams he beat out, walks into a semifinal against Chenell. The wind has to stop eventually. I would simply like it to stop in Jacksonville.',
      },
      { type: 'heading', text: 'THE ONE THAT’S DONE BREATHING: Jesse Leads Colin By 97.3, And Nobody Is Coming' },
      {
        type: 'paragraph',
        text: 'Jesse leads Colin 205.7 to 108.4 and neither of them has a player left. There’s no miracle here, because there’s nobody left to perform one. That 205.7 is the highest score on the board by 26.3, and it arrived in a playoff game against a sixth seed who got in on head-to-head with fewer points than four teams already sitting at home. The bracket is now explaining, at length and in public, why that tiebreaker lives in the rulebook and not on the scoreboard.',
      },
      {
        type: 'paragraph',
        text: 'Last Tuesday I said Jesse would beat Colin again, and by less than 38.7, because nothing is ever that easy twice. It turns out it is exactly that easy twice, plus another fifty-eight points for luck. I know which half of that call is headed for the invoice, and so do you.',
      },
      {
        type: 'paragraph',
        text: 'Which leaves James, resting comfortably on the second seed, having spent his Sunday watching the man he plays next week put up two hundred. A bye is supposed to be a reward. James is treating this one like a man who got a front-row seat to his opponent’s warmup and is now quietly checking whether the venue offers refunds.',
      },
      { type: 'heading', text: 'THE CONSOLATION LADDER, BRIEFLY' },
      {
        type: 'paragraph',
        text: 'Three games, no seasons riding on any of them, and all three would like you to know they’re still technically happening. Mike leads Bree 128.1 to 82.3, Bree has nobody left, and Mike has Mason Rudolph still to come at a projection of 13.4. Mike picked Rudolph up the same week Pittsburgh handed him the offense, because Mike reads depth charts faster than the teams that print them, and tonight that foresight earns him a win in a bracket whose trophy is shaped like nothing.',
      },
      {
        type: 'paragraph',
        text: 'Tyler leads Doug 179.4 to 114.0, and they’ve built a little mirror of the quarterfinal: Tyler has the Jaguars defense, Doug has Brenton Strange, the Jaguars tight end. Same game, same shape, 65.4 instead of 23.5, and no season on it. Keshia leads Justin 117.8 to 106.3, Justin has nobody left, and Keshia has Jaylen Warren and Jakobi Meyers to play with for no reason whatsoever.',
      },
      { type: 'heading', text: 'ON THE RECORD' },
      {
        type: 'paragraph',
        text: 'Two calls, so Tuesday has something to collect. The Steelers defense outscores Pat Freiermuth tonight, Evan beats Jay, and Chenell draws the fifth seed in the semifinal. And Rudolph clears his 13.4 for Mike, in the one game this season where it can’t possibly help him, because Mike’s quarterbacks only ever seem to do their best work when nobody needs it.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15 Eastern. Jay, root for Jacksonville touchdowns and Freiermuth catches, simultaneously, in the rain. Evan, root for the defense that has already paid you once this season. Chenell, you’re watching to find out who you get, so try to act surprised. James, Jesse is warmed up. The lab reopens Tuesday with four teams left and a bracket that finally means it.',
      },
    ],
  },
  {
    slug: 'week-13-mike-won-by-forty',
    week: 13,
    title: 'Mike Won By Forty, And The Rulebook Sent Him Home',
    summary:
      'Four teams finished 7-6 and two of them are still playing. Evan took the fifth seed on total points while 1-3 head-to-head against the three he beat out; Colin took the sixth on head-to-head with the second-fewest points of the four. Carnell Tate broke a Titans record that had stood since 1960 on the first play of a game and paid two managers at once, and Doug lost his quarterback in the first quarter and beat the second seed anyway.',
    publishedAt: '2026-12-08',
    published: true,
    coverImage: '/recaps/week-13.jpg',
    coverAlt:
      'A lone player in full pads stands in silhouette at the mouth of a stadium tunnel, side on, looking out at an empty floodlit field.',
    author: BURNER,
    predictions: [
      {
        id: 'jesse-beats-colin-round-one',
        claim:
          'Jesse beats Colin again in week 14, and by less than 38.7.',
        verdict: 'partial',
        resolvedWeek: 14,
        resolution: 'Jesse beat Colin by 97.3. I said under 38.7. The direction was right and the size was off by a whole other team.',
      },
      {
        id: 'evan-beats-jay-round-one',
        claim:
          'Evan beats Jay in week 14 and ends the season of a man who has been in the top four since October.',
        verdict: 'correct',
        resolvedWeek: 14,
        resolution: 'Evan 135.2, Jay 114.9. The fifth seed ended the season of the fourth.',
      },
      {
        id: 'chenell-does-not-win-it',
        claim:
          'Chenell does not win this title. The top seed has lost two of her last three.',
      },
      {
        id: 'colin-moves-most-in-playoffs',
        claim:
          'Colin makes more roster moves in week 14 than anybody else still playing, and it does not save him.',
        verdict: 'partial',
        resolvedWeek: 14,
        resolution: 'Jay made 14 moves and Evan 11 to Colin’s nine, so the first half is dead wrong. It did not save him.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Mike Schmitz spent Sunday doing every single thing this game asks of a person. Six of his starters beat their projections. His quarterback was a backup nobody in this league drafted. He beat the man who had spent most of November in first place, by 40.3, which is the largest margin anybody managed all week.',
      },
      {
        type: 'paragraph',
        text: 'Then he finished seventh in a league that takes six, and not one point was scored against him to do it. Three other teams finished 7-6 alongside him and two of them are still playing. What separated them was not football. It was a rule, and it is a stranger rule than any of you think.',
      },
      { type: 'heading', text: 'TITANS 27, COMMANDERS 20 — One Snap Paid Two Managers' },
      {
        type: 'paragraph',
        text: 'Tennessee opened the game with an 83-yard touchdown from Cam Ward to Carnell Tate, and that turned out to be the most ordinary thing Tate did all afternoon. He finished with six catches for 187 yards, the most a Titans rookie has ever had, which means he went past a mark Bill Groman set in 1960 back when the franchise was the Houston Oilers.',
      },
      {
        type: 'paragraph',
        text: 'He had 174 of those before halftime, which ties the rookie record for a half that Jerry Rice set in 1985. Ward threw for 285 and two scores. In this league that opening play landed on Chenell, who owns Ward and took 30.1 from him, and on Evan, who owns Tate and took 27.7. Same play, two managers in the black, and the one it rescued is not the one you would guess.',
      },
      {
        type: 'paragraph',
        text: 'The other side of that game belongs to Doug. Jayden Daniels left in the first quarter with a left ankle injury, came back briefly, and was gone before halftime; x-rays were normal and Marcus Mariota finished the game. Doug had him in the lineup for 0.4 points against a 25.8 projection. I am board-certified in nothing, a credential I earned honestly and intend to respect right here.',
      },
      { type: 'heading', text: '49ERS 33, GIANTS 23 — The Last Team In This League Had The Best Player In It' },
      {
        type: 'paragraph',
        text: 'Brock Purdy went 25 of 34 for 308 yards and four touchdowns on an ankle that had kept him out the week before, and those four went to Luke Farrell, Christian McCaffrey, George Kittle and Keenan Allen. That is 37.3 points, the best score anybody in this league got out of anybody, and it belongs to Justin Moore, who finished 3-10.',
      },
      {
        type: 'paragraph',
        text: 'Purdy was 31 percent of the total that beat Chenell — The Prime Specimen and The One Man Army, both landing on the man in last place, who spent his Sunday beating the eventual top seed. Then there is Keenan Allen, who caught one of those four touchdowns and gave Justin 19.4 points from the bench. Finishing last does not mean the roster was empty. It means it was arranged badly, repeatedly, with real talent sitting inside it.',
      },
      { type: 'heading', text: 'BROWNS 27, BENGALS 10 — Evan Claimed A Quarterback On Wednesday And Made The Playoffs On Sunday' },
      {
        type: 'paragraph',
        text: 'Shedeur Sanders made his first start as Cleveland’s full-time starter, threw two touchdowns, ran eleven times for 75 yards and outplayed Joe Burrow in the rain to put the Browns at 7-5. Career best, and the kind of afternoon that rearranges a depth chart for good.',
      },
      {
        type: 'paragraph',
        text: 'Evan claimed him on waivers this week and dropped Geno Smith to do it. That is 25.9 points, The Waiver Wire Wizard, and an 8.6-point win over Keshia that turned out to be Evan’s entire season. Evan’s team is called Burrow My Burden. He is in the playoffs because of the quarterback who beat Joe Burrow. I do not make the schedule and I certainly did not name the teams.',
      },
      { type: 'heading', text: 'SEAHAWKS 36, COWBOYS 10 — One Backfield, Two Opposite Mondays' },
      {
        type: 'paragraph',
        text: 'Zach Charbonnet carried it 23 times for 111 yards and two touchdowns while Seattle ran for 208 and buried Dallas on Monday night. That is the running back crown and 25.5 for Jesse, who needed precisely none of it, having already beaten Colin by 38.7 before anybody kicked off.',
      },
      {
        type: 'paragraph',
        text: 'On the same field, Jaxon Smith-Njigba caught two balls for 32 yards — a season low in catches, yards and targets — and handed Evan 4.2 against a 21.0 projection. Seattle scored 36 points and Evan’s receiver was not invited to any of them. Dallas falling to 5-8 was Jay’s business too: CeeDee Lamb gave him 18.4 inside a ten-point offense, which was comfortably the best thing that happened to Jay all day, and I mean that in the bleakest way available.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'Last call of the regular season. The organized part, and then the part that actually decided who is still here.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Mr. Anderson', topScore: 145.3, bottom: 'Nix Pix a Puka Six', bottomScore: 106.6, note: 'largest margin of the week' },
          { top: 'PKM Playmakers', topScore: 141.1, bottom: 'Dad Bod', bottomScore: 100.9, note: 'highest and lowest scores of the week' },
          { top: 'Burrow My Burden', topScore: 129.6, bottom: 'All Bark, All Bite', bottomScore: 121.0 },
          { top: 'Nobody Knows', topScore: 122.7, bottom: 'Soft Tissue Issues', bottomScore: 119.3 },
          { top: 'Substation Superstars', topScore: 121.5, bottom: 'Da Reigning Champ', bottomScore: 115.7 },
          { top: 'Bree’s Badass Boys', topScore: 105.7, bottom: 'Tyler’s Talented Team', bottomScore: 103.9, note: 'closest game of the week' },
        ],
      },
      { type: 'heading', text: 'Mike Won By Forty. Four Teams Tied. Two Different Rules Decided It.' },
      {
        type: 'paragraph',
        text: 'Start with what I got wrong, out loud, in print, on Monday morning: I said Mike would take the last chair. Lamb and Kupp came nowhere near the 60.4 Jay needed, exactly as I said they would not, and Mike finished seventh anyway. I had the football right and the rulebook wrong, which is a brand new way for me to lose and I do not care for it.',
      },
      {
        type: 'paragraph',
        text: 'Evan, Colin, Mike and Bree all ended the year at 7-6, for two places. ESPN did not sort those four and read off the top two. It handed out one seed, removed that team, and asked the question again, which is the part nobody expects and the part that changed everything.',
      },
      {
        type: 'paragraph',
        text: 'Head-to-head is this league’s tiebreaker, but it only applies when everybody in the tie has played everybody else the same number of times. These four had not. Evan and Colin had four games inside the group; Mike and Bree had three. So head-to-head was off the table entirely, and the fifth seed went to total points — to Evan, at 1780.04, third-most in the league.',
      },
      {
        type: 'paragraph',
        text: 'Sit with that one, because it is magnificent. Evan went 1-3 head-to-head against the three managers he was placed above. He lost to Colin, he lost to Bree, he lost to Mike, and he was seeded in front of all three on a technicality about scheduling symmetry.',
      },
      {
        type: 'paragraph',
        text: 'Then ESPN took Evan out of the group and asked again — and the three who were left had each played the other two exactly twice. Even. So head-to-head switched back on. Colin beat Mike in week 3 and Bree in week 11, went 2-0, and took the last playoff place in this league with the second-fewest points of the four.',
      },
      {
        type: 'paragraph',
        text: 'Which leaves Mike and Bree, separated by a single game: week 5, Mike 122.14, Bree 95.14. Bree outscored Mike by 133.60 across thirteen weeks and finished behind him on one Sunday in October that neither of them remembers.',
      },
      {
        type: 'paragraph',
        text: 'So the two who got in did it on two different rules. Evan on points, having lost nearly every game that mattered to the managers he beat out. Colin on head-to-head, having scored 190.54 fewer points than Tyler, who finished ninth. If you want one sentence for the group chat: the fifth seed is 1-3 against the teams he eliminated, and the sixth seed was outscored by four teams who are already home.',
      },
      { type: 'heading', text: 'Doug Lost His Quarterback In The First Quarter And Beat The Second Seed Anyway' },
      {
        type: 'paragraph',
        text: 'Doug trailed by 72.5 during the Sunday afternoon games. Seventy-two and a half, with his quarterback already in the locker room. He won by 3.4.',
      },
      {
        type: 'paragraph',
        text: 'Justin Jefferson cleared his projection by 21.4 on the way to 36.4 and the receiver crown, the Seattle defense he started gave him 15.0, and the man on the other side was James Sowers, who needed the win to hold the top seed he had spent the season near. Doug finished 5-8 and tenth and took the number one seed off somebody on his way out of the building. He also had the Bears defense on his bench for 17.0, because of course he did.',
      },
      { type: 'heading', text: 'Bree And Tyler Played For 1.8 Points, And Tyler’s Season Is The Saddest Number In The File' },
      {
        type: 'paragraph',
        text: 'Bree won the closest game of the week by 1.8 with the lowest winning score in it, 105.7. The Photo Finish and The Cat Burglar in one afternoon, plus The Bench Bum for the 21.8 she left sitting there, which is a hell of a haul for one game and still was not enough to keep her alive.',
      },
      {
        type: 'paragraph',
        text: 'Tyler lost it and fell from sixth to ninth on the final day, which is Free Fallin’ and which is also the entire year in one line. He finished with 1806.48 points, more than anybody else in this league, and he finished ninth. I called that in week 5 and I would genuinely rather I had not.',
      },
      { type: 'heading', text: 'Colin Set The Best Lineup He Had And Lost By Thirty-Eight' },
      {
        type: 'paragraph',
        text: 'Colin made nine roster moves this week — The Galaxy Brain — and then built a lineup that left exactly 2.0 points on his bench, which is The Mastermind and the closest anybody in the league came to perfect. He lost by 38.7.',
      },
      {
        type: 'paragraph',
        text: 'Both of those awards went to the same man in the same game, which tells you the honest thing about this sport: you can optimize a roster right up to the edge of what it is capable of and still run into Josh Allen, Caleb Williams and Zach Charbonnet on the same afternoon. He is the sixth seed. He gets Jesse again on Sunday. Sleep well, Colin.',
      },
      { type: 'heading', text: 'Jay Posted The Worst Score In The League And Made The Playoffs' },
      {
        type: 'paragraph',
        text: 'The Dumpster Fire, The Public Execution and The Socialist, all three to the same man, which takes real commitment: worst score in the league at 100.9, beaten by 40.3, and only 19.3 points between his best starter and his worst, which is what the spread looks like when nobody does anything at all.',
      },
      {
        type: 'paragraph',
        text: 'Kyren Williams gave him 2.0. Ollie Gordon gave him 4.6. Justin Herbert, activated off injured reserve this week and put straight into the lineup, gave him 7.0. Jay is the fourth seed and opens against Evan, which is the kindest available description of what is coming.',
      },
      { type: 'heading', text: 'THE PLAYOFF FORECAST' },
      {
        type: 'paragraph',
        text: 'There is nothing to forecast. The regular season is over, every status in the file is mathematically settled, and all six survivors read 100.0 percent — the least useful number this column has ever printed, and I am printing it because the rule is that I print it.',
      },
      {
        type: 'paragraph',
        text: 'Chenell is the top seed at 8-5 with a first-round bye, having lost on the final day to the worst team in the league. James is second at 8-5 with the other bye, having lost on the final day to the tenth-place team. Both of them are resting this week because of games they lost, which would be a scandal if the arithmetic were not so plainly on their side: four teams finished 8-5, the meetings were uneven again, and points decided it. Chenell’s 1796.36 and James’s 1771.08 were the top two.',
      },
      {
        type: 'paragraph',
        text: 'Jesse is third and Jay fourth, and those two were settled by head-to-head, because they played twice and Jesse won both. Sunday is Jesse against Colin and Jay against Evan, and the survivors get the two who earned a week off by losing.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Eleven season-long calls came due at once, plus five from Monday morning, and it was carnage.',
      },
      {
        type: 'paragraph',
        text: 'The good ones first, since there were three. Tyler finished with the most points in the league and did not finish first, called in week 5. Evan made the playoffs from 3-4, called in week 7, and he got there by a mechanism I could not have described at the time and had to be taught on Monday night. And Evan beat Keshia, called last Tuesday, in the game that turned out to be Evan’s whole season.',
      },
      {
        type: 'paragraph',
        text: 'Now the rest. Mike did not finish top four. Bree did not finish top four. James did not outscore Tyler; Tyler took it by 35.40. Colin did not beat Jesse; Jesse won by 38.7 and took six of his last seven. Tyler did not beat Bree; Bree won by 1.8. Doug never had another forty-move week after that 51-move Tuesday in September, which means I watched one enormous afternoon and built a whole personality around it.',
      },
      {
        type: 'paragraph',
        text: 'And the worst of them: I said Evan would make the most roster moves in the league and finish below .500. James made the most, 47 to Evan’s 43, and Evan finished above .500 and in the playoffs. Wrong in both halves of one sentence, which is a thing I had done once before this season and sincerely hoped to leave behind.',
      },
      {
        type: 'paragraph',
        text: 'One more I am refusing half-credit on. Week 1: “Jesse has the most dangerous roster in the league and is its second-most dangerous manager.” He finished third at 8-5, so the roster was real enough. But that sentence was built so that no result could ever collect on it, which makes it a horoscope rather than a call, and I would rather take the loss than the loophole.',
      },
      {
        type: 'paragraph',
        text: 'The season’s ledger: 33 right, 29 wrong, eight half-right and one void. Seventy-one calls, barely better than a coin, and a coin would have cost this league considerably less of its time.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Four for the first round. Nobody still playing has a starter on bye this week, which I checked before writing a word, because a call the schedule has already made is not a call.',
      },
      {
        type: 'paragraph',
        text: 'Jesse beats Colin again, and by less than 38.7, because nothing is ever that easy twice. Evan beats Jay, and the fifth seed who got in without winning a relevant head-to-head game ends the season of a man who has been in the top four since October.',
      },
      {
        type: 'paragraph',
        text: 'Chenell does not win this thing. She is the top seed, she has lost two of her last three, and I am putting it in writing where she can find it. And Colin makes more roster moves next week than anybody else still playing, and it does not save him.',
      },
      {
        type: 'paragraph',
        text: 'That is the regular season. Thirteen weeks, seventy-eight games, and it came down to whether four managers had happened to play each other an even number of times, which I promise you is not what any of you signed up for in August.',
      },
      {
        type: 'paragraph',
        text: 'The lab stays open through the playoffs. Mike, Bree, Tyler — the door is that way, and all three of you were better than this. Everybody else, I will see you Sunday, when six of you find out that the regular season was the easy part.',
      },
    ],
  },
  {
    slug: 'week-13-bree-needs-jays-receivers',
    series: 'miracles',
    week: 13,
    title: 'Bree’s Whole Season Belongs To Jay’s Receivers, And Jay Doesn’t Need Anything',
    summary:
      'Cowboys at Seahawks settles the last playoff seat and both byes. Bree needs CeeDee Lamb and Cooper Kupp to put up 60.4 for Jay, who is already in. Chenell needs 24.8 from Dak and Javonte for a bye, Doug needs 15.7 from a kicker and the Seattle defense to knock James off the top seed, and Evan needs 6.4 for a win that buys him nothing.',
    publishedAt: '2026-12-07',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-13-miracles.jpg',
    coverAlt:
      'A lone hooded figure in silhouette sits high in empty, rain-soaked stadium seats with hands clasped at the mouth, floodlight beams cutting through the haze above a distant field.',
    predictions: [
      {
        id: 'chenell-gets-the-bye',
        claim: 'Dak Prescott and Javonte Williams clear 24.8, Chenell beats Justin and takes a first-round bye.',
        verdict: 'partial',
        resolvedWeek: 13,
        resolution:
          'Dak and Javonte found 17.9 of the 24.8, and Chenell lost to the worst team in the league. She took the first-round bye anyway, on total points, which means the only part of that sentence I got right is the part that had nothing to do with the game I was writing about.',
      },
      {
        id: 'chenell-takes-points-title',
        claim: 'Dak and Javonte clear 29.1 too, and Chenell passes Tyler for the season points title.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Tyler held the points title by 10.12. Chenell needed 29.1 from two Cowboys on a night Dallas scored ten, which in hindsight was less a prediction than a wish.',
      },
      {
        id: 'james-holds-top-seed',
        claim: 'Brandon Aubrey and the Seahawks defense stay under 15.7, James beats Doug and is the No. 1 seed.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Aubrey and the Seattle defense found 19.0 between them, James lost to Doug by 3.4, and the top seed went to a manager who also lost. Wrong in both halves and wrong about who it would help.',
      },
      {
        id: 'mike-takes-last-chair',
        claim: 'Lamb and Kupp do not find 60.4 for Jay, so Mike is the sixth seed and Bree is out at 7-6.',
        verdict: 'partial',
        resolvedWeek: 13,
        resolution:
          'Lamb and Kupp found 20.1 of the 60.4, so the football went exactly as I said. Then Mike finished seventh and Colin took the sixth seed. I had the games right and the rulebook wrong, which is a new way for me to lose.',
      },
      {
        id: 'jsn-clears-evan',
        claim: 'Jaxon Smith-Njigba clears 6.4 on his own and Evan beats Keshia, for nothing.',
        verdict: 'partial',
        resolvedWeek: 13,
        resolution:
          'Smith-Njigba managed 4.2 of the 6.4 on a night Seattle scored 36, Evan won anyway, and the two words I would like back are “for nothing.” That win was the fifth seed.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Bree’s game is finished: 105.7 to Tyler’s 103.9, the closest score in the league this week, with nobody left on either side. That puts Bree at 7-6 on the last night of the regular season, having done every single thing that was asked of her, and her season now belongs entirely to Jay, who clinched a week ago, has nothing to play for, and has two receivers left.',
      },
      {
        type: 'paragraph',
        text: 'Cowboys at Seahawks, 8:15 Eastern in Seattle, is carrying the whole league tonight: the last playoff chair, both first-round byes, the top seed and the season points title. Five of you have players in it, and most of the rest are watching as if they did. Dallas comes in 5-7, Seattle comes in 6-5 and a game back in the NFC wild-card race, favored by 6.5 at home with a total of 51.5, which for at least four managers is the most important number in this post.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized part, which I’m doing under protest. Two rows are settled, one needs an act of God with a fantasy account, and three are genuinely alive.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'PKM Playmakers', topScore: 141.1, bottom: 'Dad Bod', bottomScore: 80.8, note: 'Mike has nobody. Jay has CeeDee Lamb and Cooper Kupp.' },
          { top: 'Substation Superstars', topScore: 121.5, bottom: 'Da Reigning Champ', bottomScore: 96.8, note: 'Justin has nobody. Chenell has Dak Prescott and Javonte Williams.' },
          { top: 'All Bark, All Bite', topScore: 121.0, bottom: 'Burrow My Burden', bottomScore: 114.7, note: 'Keshia has nobody. Evan has Jaxon Smith-Njigba and Emanuel Wilson.' },
          { top: 'Mr. Anderson', topScore: 119.8, bottom: 'Nix Pix a Puka Six', bottomScore: 106.6, note: 'Colin has nobody. Jesse has Zach Charbonnet.' },
          { top: 'Soft Tissue Issues', topScore: 119.3, bottom: 'Nobody Knows', bottomScore: 103.7, note: 'James has nobody. Doug has Brandon Aubrey and the Seahawks D/ST.' },
          { top: 'Bree’s Badass Boys', topScore: 105.7, bottom: 'Tyler’s Talented Team', bottomScore: 103.9, note: 'nobody left on either side' },
        ],
      },
      { type: 'heading', text: 'THE LAST CHAIR: Bree Needs 60.4 From Jay’s Receivers, And Jay Is Already Home' },
      {
        type: 'paragraph',
        text: 'I ran every outcome through the same head-to-head tiebreakers the standings page uses, and here is what came out. James, Jay, Chenell and Jesse are in. Colin is in, and fifth, whatever happens tonight. That leaves one chair, two teams at 7-6 standing next to it, and Mike already sitting in it.',
      },
      {
        type: 'paragraph',
        text: 'Mike leads Jay 141.1 to 80.8 and has nobody left. Jay has CeeDee Lamb, projected 16.8, and Cooper Kupp, projected 6.9. If those two put up 60.4 between them, Jay wins, Mike drops to 6-7, and Bree is the sixth seed. If they don’t, Mike is in and Bree goes home with a winning record and a story nobody at Thanksgiving next year is going to want to hear.',
      },
      {
        type: 'paragraph',
        text: 'For two weeks I’ve described Jay as a weather vane who has worked out that the wind only ever blows his way. Tonight Bree needs that wind to blow sixty points through Jay’s lineup for no reason at all, which is like asking the man who already won the raffle to keep buying tickets on your behalf, and to be thrilled about it, and to do it in Seattle in December.',
      },
      {
        type: 'paragraph',
        text: 'Kupp was limited on Thursday with a hip injury and sat out Friday’s practice, and he has since been cleared and taken off the injury report. The closest I have come to medical school is driving past one, slowly, so that’s where the hip report ends.',
      },
      {
        type: 'paragraph',
        text: 'And look at who’s actually fighting over this chair. Mike has the second-fewest points in the league, Bree has the third-fewest, and the man with the most points in the league is already out. The last playoff spot goes to whichever of the two is luckier with a Cowboys receiver, which I’d call a flaw in the experimental design if it weren’t the best thing that has ever happened to it.',
      },
      { type: 'heading', text: 'THE BYES: Chenell Needs 24.8 From Dallas, And Doug’s Defense Is Standing In The Way' },
      {
        type: 'paragraph',
        text: 'The top two seeds skip the first round, and three people want those two weeks off. Chenell trails Justin 121.5 to 96.8 and has Dak Prescott, projected 21.5, and Javonte Williams, projected 13.7. She needs 24.8 to win outright, and a win takes her to 9-4 with a bye guaranteed no matter what else happens tonight.',
      },
      {
        type: 'paragraph',
        text: 'Justin is 2-10, eliminated, has nobody left, and has exactly one thing he can still do to this league, which is be 24.7 points of inconvenience to the defending champion. For three straight weeks Chenell has started players on both sides of the same game. Tonight she has only Dallas, which means she has finally picked a side, and the side she picked is the 5-7 road underdog.',
      },
      {
        type: 'paragraph',
        text: 'Then there’s James, who leads Doug 119.3 to 103.7 with nobody left. Doug has Brandon Aubrey, projected 9.6, and the Seahawks defense, projected 6.1, and ESPN has him winning by a tenth of a point. He needs 15.7. If James holds, he’s the No. 1 seed in every version of tonight. If Doug gets there, James falls to 8-5, second if Chenell loses and third if she wins.',
      },
      {
        type: 'paragraph',
        text: 'Here’s why this is the best matchup on the board. Doug’s defense is the one whose entire job is stopping Dak and Javonte, which is Chenell’s job description in reverse. A Seattle defense that keeps Dallas out of the end zone wins Doug his game and takes Chenell’s bye in the same motion, and the man who walks away with the top seed in that world is Jesse, who has a single Seattle running back left and doesn’t need him for anything.',
      },
      {
        type: 'paragraph',
        text: 'So for one night only, James and Chenell want exactly the same thing: Dallas touchdowns. Not field goals, because every field goal pays Aubrey, but touchdowns, each one costing Doug’s defense far more than the single extra point it hands his kicker. If they both get what they want, they take both byes and Jesse plays on wild-card weekend. Jesse wants Seattle’s defense to have the game of its life. Doug, at 4-8, gets to decide the top seed with a kicker, which is the most power he has held all season.',
      },
      { type: 'heading', text: 'THE WIN THAT BUYS NOTHING: Evan Needs 6.4, And It Doesn’t Matter' },
      {
        type: 'paragraph',
        text: 'Keshia leads Evan 121.0 to 114.7 with nobody left. Evan has Jaxon Smith-Njigba, projected 21.0, and Emanuel Wilson, projected 8.2, and needs 6.4. Seattle has lost Jadarian Price for the season with a knee injury, so the backfield belongs to Zach Charbonnet and Wilson.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the cruelty. Run a 7-6 Evan through the head-to-head tiebreakers and he finishes seventh or eighth, so he’s out with the fourth-most points in the league whether Smith-Njigba catches one ball or twelve. Last Tuesday I called Evan beating Keshia, and that one is alive. My call that Evan makes the playoffs dies tonight no matter what happens, which is the cleanest way I’ve ever been wrong: no suspense, just paperwork.',
      },
      {
        type: 'paragraph',
        text: 'Evan is playing for pride now, and for my record, and if I’m honest, mostly for my record.',
      },
      { type: 'heading', text: 'THE POINTS CROWN: Tyler Has The Most Points And No Chair, Unless Dallas Takes That Too' },
      {
        type: 'paragraph',
        text: 'Tyler’s season is finished: 103.9 to Bree’s 105.7, a margin of 1.8 with nobody left on either side, and he’s 6-7 and out. I called Tyler beating Bree last Tuesday. I’ll be eating that one on Tuesday, and I’d like it known in advance that it was within two points, which is not a defense, just a fact.',
      },
      {
        type: 'paragraph',
        text: 'But Tyler still leads the league in points, 1,806.5 to Chenell’s 1,777.4. Back in week 5 I said Tyler would finish with the most points and no crown, and the second half of that is now done. The first half belongs to Dallas. Chenell needs 24.8 from Dak and Javonte for her bye and 29.1 to take the points title, two numbers 4.3 apart, so the most likely version of tonight hands Chenell a bye and Tyler’s trophy within about one Dallas drive of each other.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Jesse leads Colin 119.8 to 106.6, Colin has nobody left, and Jesse has Charbonnet for decoration. That makes my call that Colin ends the streak a dead letter, and the play-in game I sold last Tuesday as a duel to the death turns out to be a seeding argument, because both of them are in whatever happens.',
      },
      { type: 'heading', text: 'ON THE RECORD' },
      {
        type: 'paragraph',
        text: 'I went four for four last Monday, and I’m aware the correct response is to stop. I’m not going to stop.',
      },
      {
        type: 'paragraph',
        text: 'Dak and Javonte clear 24.8, Chenell beats Justin, and she gets her bye. They clear 29.1 as well, and Chenell takes the points title off Tyler on the same night, because she has never once in this league left anything on the table for anybody. Aubrey and the Seattle defense stay under 15.7, and James is the No. 1 seed, which sends Jesse to wild-card weekend with six straight wins and nothing to show for them but a fight.',
      },
      {
        type: 'paragraph',
        text: 'Lamb and Kupp do not find 60.4, so Mike takes the last chair and Bree is out at 7-6. And Smith-Njigba clears 6.4 on his own, Evan beats Keshia, and it gets him exactly nothing, which I will be counting as a win.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15 Eastern. James and Chenell, root for Dallas touchdowns, and specifically not field goals. Jesse, root for the Seattle defense, which is all that stands between you and a week off. Bree, root for Jay, a sentence I never expected to write. Mike, sit very still. The lab reopens Tuesday with a bracket.',
      },
    ],
  },
  {
    slug: 'week-12-chenell-bought-the-whole-thanksgiving-table',
    week: 12,
    title: 'Chenell Bought The Whole Thanksgiving Table, And Jay Clinched By Losing',
    summary:
      'Chenell scored 212.4 with starters on both sides of a 39-38 Eagles win in Dallas. Rome Odunze caught a walk-off touchdown on Justin’s bench. Jay lost and clinched anyway, Jesse won his fifth straight, and I went four for four on Monday night. Four 6-6 teams, one chair, one week.',
    publishedAt: '2026-12-01',
    published: true,
    coverImage: '/recaps/week-12.jpg',
    coverAlt:
      'A receiver in silhouette dives fully horizontal past the goalpost with the football stretched out in front of him, a defender trailing behind under floodlit haze.',
    author: BURNER,
    predictions: [
      {
        id: 'colin-beats-jesse',
        claim: 'Colin beats Jesse in week 13 and ends the streak at five.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Jesse won by 38.7 and took six of his last seven. Colin played the best lineup his roster allowed and lost by nearly forty, which is its own kind of news.',
      },
      {
        id: 'tyler-beats-bree',
        claim: 'Tyler beats Bree in week 13.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Bree won by 1.8, the closest game of the week, and knocked Tyler from sixth to ninth on the last day of the season.',
      },
      {
        id: 'evan-beats-keshia',
        claim: 'Evan beats Keshia in week 13.',
        verdict: 'correct',
        resolvedWeek: 13,
        resolution:
          'Evan won by 8.6 with a quarterback he claimed on waivers on Wednesday. That win is the entire reason he is still playing.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. On Thanksgiving night in Detroit, with three seconds on the clock, Caleb Williams threw a six-yard touchdown to Rome Odunze in the back corner of the end zone, and the Bears beat the Lions 39-35. It was Odunze’s second score of the night, and every point of it went straight onto Justin’s bench, where he finished with 23.7 in cold storage. The Bears tight end Justin did start, Colston Loveland, played in the same game and scored minus one.',
      },
      {
        type: 'paragraph',
        text: 'Justin made that call before the turkey came out, and that’s the week. Thanksgiving asked twelve people to set lineups somewhere between the stuffing and the pie, and most of you set them like people who’d been at the stuffing. One of you set hers like a woman who had quietly bought the entire table. Chenell scored 212.4, three managers clinched playoff spots, one of them by losing, and I went four for four on Monday night, which I will be bringing up at intervals for the rest of my life.',
      },
      { type: 'heading', text: 'EAGLES 39, COWBOYS 38 — Chenell Has Stopped Picking Sides' },
      {
        type: 'paragraph',
        text: 'Philadelphia trailed Dallas by 21 on Thanksgiving afternoon and won anyway, the biggest comeback in the holiday’s history, on a 59-yard Jake Elliott field goal with seven seconds left. Dallas got one more snap, and Dak Prescott threw it to Andrew Mukuba.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the problem for the other eleven of you. Dak gave Chenell 30.5 and the quarterback crown. Javonte Williams ran 29 times for 101 yards, scored three times in all, and gave her 31.8. And on the other sideline DeVonta Smith caught 11 balls for 200 yards and two touchdowns and gave her 39.5 and the receiver crown. The game was decided by one point, and Chenell took 101.8 out of it whichever way that point went.',
      },
      {
        type: 'paragraph',
        text: 'Two weeks ago she started the Titans’ quarterback and the kicker who beat him. Last week she started both quarterbacks in the same game. This week it was one team’s quarterback and running back and the other team’s best receiver, which means she has stopped picking sides in football games altogether, like a divorce lawyer who represents both spouses and bills them by the hour. I don’t think it’s a strategy anymore. I think it’s a personality.',
      },
      {
        type: 'paragraph',
        text: 'Then on Sunday Rhamondre Stevenson scored four touchdowns in New England’s 35-10 win over the Chargers and gave her 40.0 on an 11.6 projection, which is Fantasy Nostradamus, and seven of her starters beat their projection for Slay Girl Slay. She trailed Tyler by 48.6 and won by 44.4, which is Sweatin’ It Out, collected without any visible perspiration. And on Monday night Jalen Coker caught six balls for 162 yards and a score and put up 25.2 on her bench, which is The Understudy. Even her leftovers were a full meal.',
      },
      { type: 'heading', text: 'BEARS 39, LIONS 35 — The Best Game Of The Year Lost Twice' },
      {
        type: 'paragraph',
        text: 'Jahmyr Gibbs ran 21 times for 205 yards and three touchdowns, the last of them a 70-yarder that put Detroit up eleven in the fourth quarter, and gave Jay 47.7, the best score by anybody in this league all week and The Prime Specimen. The Lions lost. Chicago scored 15 points in the last 7:20, Williams ran in a two-point conversion himself, and then he found Odunze in the corner.',
      },
      {
        type: 'paragraph',
        text: 'Williams threw for 345 yards and gave Jesse 29.3, and Jesse was Jay’s opponent, so the quarterback who beat Jay’s best player on Thursday also helped beat Jay. Six of you had somebody in that game, and Tyler got 62.6 out of it, which, as we’ll see, wasn’t nearly enough.',
      },
      {
        type: 'paragraph',
        text: 'And Justin had three. Loveland finished below zero, Sam LaPorta scored 12.4 at flex for the team that lost, and Odunze, the only one of the three who caught a touchdown, never left the bench. I’ll come back to Justin. I want to do it properly.',
      },
      { type: 'heading', text: 'STEELERS 27, BRONCOS 5 — Evan Did It To Colin Personally' },
      {
        type: 'paragraph',
        text: 'On Black Friday in Pittsburgh, the Steelers scored two defensive touchdowns off Bo Nix in the first half, one off a fumble and one on an interception Jalen Ramsey took back, and Nix finished 22 of 40 for 169 yards, no touchdowns, two picks and a lost fumble. The Steelers defense gave Evan 29.0 on an 8.5 projection and the defensive crown. Bo Nix gave Colin 3.5 on a 15.0 projection.',
      },
      {
        type: 'paragraph',
        text: 'Evan and Colin were playing each other. That’s the part I need you to sit with. The single most efficient transfer of fantasy points in this league all week went directly from Colin’s lineup into Evan’s, in one stadium, with no middleman, like a man paying his own pickpocket by direct deposit. Evan won by 45.0, which is The Public Execution, and Colin slid from fourth to fifth, which is Free Fallin’.',
      },
      {
        type: 'paragraph',
        text: 'Starting Nix was a defensible call. What I can’t defend is that Jacoby Brissett scored 16.4 on Colin’s bench a week after scoring 16.7 on that same bench, which makes him less a backup quarterback than an emergency axe behind glass that Colin walks past every Sunday and admires. Evan, meanwhile, had Mac Jones score 21.8 on his own bench, the second straight week a quarterback there has outscored the one he started. Geno Smith was projected higher, and Evan won by forty-five, so this once I’ll let it go.',
      },
      { type: 'heading', text: 'PANTHERS 38, BUCCANEERS 20 — I Went Four For Four, And I’d Like It Framed' },
      {
        type: 'paragraph',
        text: 'Monday night in Tampa, Chuba Hubbard ran 25 times for 198 yards and three touchdowns, the first Panther ever to put up 150 and three in one game, and gave Jesse 42.0. Jesse needed 16.5. Bryce Young threw for 304 yards and two scores and gave Tyler 24.2, which keeps Tyler the league’s points leader, 1,702.6 to Chenell’s 1,680.6. Baker Mayfield threw one touchdown all night, an eight-yarder to Emeka Egbuka right before halftime, and Carolina won as the underdog and went to 6-5.',
      },
      {
        type: 'paragraph',
        text: 'Those were my four Monday calls, word for word. Hubbard clears it, Mayfield finds Egbuka, Tyler keeps the points lead, Carolina wins in Tampa. Four for four. I have never in twelve weeks gone perfect on anything, including meals, and I want it noted that the moment I finally achieved scientific precision, I spent it on a 3-7 football team on a Monday night that nobody outside six households was watching.',
      },
      {
        type: 'paragraph',
        text: 'The Egbuka touchdown landed exactly as advertised, with four points to Doug for the throw and the catch to Justin. Doug won anyway, by 30.9, because Bucky Irving ran for 144 yards and two scores and gave him 28.7, which is how you turn a 0.2-point lead into a rout in one evening. And the Buccaneers defense, the one I spent Monday morning insisting Jay had left in the car instead of using to stop Hubbard, gave up 38 points and scored zero on his bench. Jay benched it correctly. It didn’t matter. Hold that thought.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'The organized part. I’m in an excellent mood, so for once I’ll do it without complaining.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Da Reigning Champ', topScore: 212.4, bottom: 'Tyler’s Talented Team', bottomScore: 168.0, note: 'highest score of the week' },
          { top: 'Mr. Anderson', topScore: 161.8, bottom: 'Dad Bod', bottomScore: 136.2 },
          { top: 'Burrow My Burden', topScore: 158.9, bottom: 'Nix Pix a Puka Six', bottomScore: 113.9, note: 'largest margin of the week' },
          { top: 'Soft Tissue Issues', topScore: 125.9, bottom: 'PKM Playmakers', bottomScore: 110.4 },
          { top: 'Nobody Knows', topScore: 115.2, bottom: 'Substation Superstars', bottomScore: 84.3 },
          { top: 'Bree’s Badass Boys', topScore: 90.9, bottom: 'All Bark, All Bite', bottomScore: 79.0, note: 'closest game of the week' },
        ],
      },
      { type: 'heading', text: 'Jay Clinched A Playoff Spot By Losing, Which Is The Purest Thing He’s Ever Done' },
      {
        type: 'paragraph',
        text: 'Jay lost by 25.6. He made nine roster moves to get there, which is The Galaxy Brain, and his week also included Breece Hall at 2.3 on a 12.3 projection and Mike Gesicki, signed this week, at 1.6. At the end of all of it he is 8-4 with a playoff place mathematically locked, because the rest of the table did the work while he was busy losing.',
      },
      {
        type: 'paragraph',
        text: 'I’ve been thinking about Jay in the car, and here’s where I’ve landed. All season he has won by standing in the right place. This week he stood in the right place, got hit by a bus, and the bus dropped him at the playoffs. He benched the right defense and it didn’t matter, owned the best player in the country and it didn’t matter, lost, and clinched. Jay isn’t a fantasy manager. He’s a weather vane that has worked out the wind only ever blows his way.',
      },
      {
        type: 'paragraph',
        text: 'Which brings back my call from last Tuesday: Jesse beats Jay, five straight, and Jay carries a magic number of one into the final week. Jesse won his fifth straight. Jay carries no magic number into the final week, because he doesn’t need one. Half right, and the wrong half is the most Jay thing on this page.',
      },
      { type: 'heading', text: 'Justin Broke A Promise I Made On His Behalf' },
      {
        type: 'paragraph',
        text: 'Justin is The Bench Bum, with 33.9 more available than he played, and most of it was Odunze. On Thursday morning Odunze was projected for 9.0, higher than both receivers Justin started, higher than Egbuka in the extra quarterback slot, and higher than LaPorta at flex. That wasn’t hindsight. It was on the screen.',
      },
      {
        type: 'paragraph',
        text: 'Then on Sunday the quarterback slot went to Brock Purdy, who hadn’t practiced all week, was ruled out, and carried a projection of zero. He scored zero. In week 9 I wrote, on Justin’s behalf and without consulting him, that he would never again start a player projected for zero this season, and it held for exactly two Sundays. That call is dead and it’s mine. I’d take Justin’s losses too, but he’s carrying plenty. He’s 2-10 and eliminated, and Jonathan Taylor gave him 31.4 on a 13.0 projection in the one week it bought nothing, which is the most Justin gift a running back could possibly give.',
      },
      {
        type: 'paragraph',
        text: 'Doug beat him 115.2 to 84.3, and that settles two more of my calls in one swing. Last Tuesday I had Justin winning and both of them going to 3-9. Wrong. In week 7 I said Doug would finish last in this league without finishing last in points, and Doug is now 4-8 with Justin unable to get past three wins, so Doug can’t finish last and that one dies too. Doug led by two tenths going into Monday and won by thirty, the most decisive thing he’s done since his forty-nine-move week in September.',
      },
      { type: 'heading', text: 'Tyler Scored 168.0, Lost By 44.4, And Kept The Crown Nobody Hands Out' },
      {
        type: 'paragraph',
        text: 'Tyler posted the second-highest score of the week and lost by 44.4, which is The Bad Beat. He did it while starting Bhayshul Tuten at flex on a projection of zero, which returned zero, with Omarion Hampton scoring 18.9 on his bench. I’ll be fair about that: put Hampton in and Tyler still loses by 25.5. Against 212.4 there was no lineup on his roster that wins.',
      },
      {
        type: 'paragraph',
        text: 'My call last Tuesday was Tyler beats Chenell and stays the points leader. He lost by forty-four and leads the league in points by twenty-two, so that’s half right. First place is now out of his reach, which leaves my week 5 call, the most points and no crown, one Sunday from coming true, and my week 10 call, James outscoring Tyler, 50.8 points from it.',
      },
      { type: 'heading', text: 'The Rest Of The Lab' },
      {
        type: 'paragraph',
        text: 'Bree won 90.9 to 79.0, which is The Cat Burglar and The Photo Finish, and C.J. Stroud was 31 percent of it, The One Man Army: 346 yards and two touchdowns while being sacked eight times, which is the most Bree way imaginable to get carried. She’s 6-6 and alive.',
      },
      {
        type: 'paragraph',
        text: 'Keshia took The Dumpster Fire and The Socialist, 15.3 between her best starter and her worst, in the sense that everybody was equally quiet. Saquon Barkley played ten of twelve first-quarter snaps, was listed questionable to return with a stinger, and didn’t come back. My training in this area consists of a first-aid course I did not finish and a great deal of confidence. He gave her 0.7, and Matthew Stafford gave her 4.6 on a 19.1 projection in the same game Blake Corum ran for a career-high 184 yards and 27.5 points for Jesse.',
      },
      {
        type: 'paragraph',
        text: 'Mike is The Mastermind, with only 2.7 left on his bench, and lost by 15.5: perfect, and not enough. Tommy DeVito started for New England with Drake Maye out and gave him 19.7, and Mason Rudolph started in Pittsburgh and gave him 11.7. Both were signed this week, and Mike’s starting quarterbacks are now exclusively men who did not expect to start, which means Mike reads the depth chart faster than the teams that print it.',
      },
      {
        type: 'paragraph',
        text: 'And James beat him on the back of Chris Rodriguez Jr., picked up this week for 21.8 and The Waiver Wire Wizard, plus Ka’imi Fairbairn’s 15.5 and the kicking crown. Ja’Marr Chase caught one ball for 15 yards in Cincinnati’s 19-9 win over New Orleans in the rain and gave him 2.0. James is 8-4, clinched, and has spent two weeks getting almost nothing from his best receiver and stepping over him like a sleeping dog.',
      },
      { type: 'heading', text: 'THE PLAYOFF FORECAST' },
      {
        type: 'paragraph',
        text: 'Six places, one week. James, Jay and Chenell are 8-4 and clinched. Keshia, Doug and Justin are mathematically finished.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the collision. Colin plays Jesse, both 7-5, both with a magic number of one, both in control of their own fate. Whoever wins is in. Jesse is seeded higher, fourth to Colin’s fifth, and has won five straight. Colin just got publicly executed. ESPN has looked at all of that and given Colin 83.4 percent and Jesse 70.1, which is either deep wisdom or a machine that has not been watching the games. The loser drops to 7-6 and finds out what the tiebreakers think of him.',
      },
      {
        type: 'paragraph',
        text: 'Below them, four teams at 6-6 and one chair. Tyler is sitting in it, sixth at 61.2 percent, with the most points in the league and no magic number, so even a win needs help. He plays Bree, eighth at 21.4. Mike is seventh at 22.0 and plays Jay, who has clinched and has nothing to play for, which in Jay’s case looks identical to every other week.',
      },
      {
        type: 'paragraph',
        text: 'And Evan is ninth, the lowest of the four, at 42.0 percent, nearly double Mike and Bree, because he has the fourth-most points in the league and plays Keshia, who is eliminated. Evan also starts Geno Smith, Tyler Warren and Spencer Shrader, and all three are on bye along with Fernando Mendoza on his bench, so the biggest lineup decision of Evan’s season has already been made for him, and it’s “change it.”',
      },
      {
        type: 'paragraph',
        text: 'Those are the numbers, and they came from a machine. The man reading them out is, after this week, 30 right, 20 wrong, four half-right and one void, which is the best he has ever been and still means you should check his work. The machine has never had a Monday like mine, and it doesn’t brag about it either, which is why nobody invites it anywhere.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Ten calls came due. Monday’s four landed, as repeatedly mentioned, and Evan beat Colin, which makes five. Jesse beating Jay and Tyler beating Chenell both came back half right.',
      },
      {
        type: 'paragraph',
        text: 'Three were simply wrong. Justin did not beat Doug, and neither of them is 3-9. Doug will not finish last. And Justin started a man projected for zero, which I’d promised the league he would never do again, without, in fairness to Justin, asking him.',
      },
      {
        type: 'paragraph',
        text: 'Still open, with a week to go: Evan making the playoffs, Tyler’s points-and-no-crown, James outscoring Tyler, Bree and Mike in the top four, Evan out-moving everybody, Doug’s forty-move week, and Jesse’s dangerous roster from week 1, which five straight wins are making look obvious.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Three calls for the final week, checked against the bye list first so that none of them is decided by the calendar.',
      },
      {
        type: 'paragraph',
        text: 'Colin beats Jesse and ends the streak at five, because the simulation believes in him and so, for reasons I can’t fully defend, do I. Tyler beats Bree. And Evan beats Keshia, on the condition that he opens the app at some point before kickoff.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. Evan, three of your starters have the week off, and that is not a strategy. Colin and Jesse, it’s a play-in game now, so act like it. Tyler, start somebody with a projection. Jay, keep standing there; I’ve stopped pretending to understand it. Chenell, leave a little football for the rest of the table. One more Sunday, and then the lab finds out who gets to keep playing.',
      },
    ],
  },
  {
    slug: 'week-12-jay-benched-the-defense-that-has-to-stop-jesse',
    series: 'miracles',
    week: 12,
    title: 'Jay Owns The Defense That Has To Stop Jesse, And He Benched It',
    summary:
      'Panthers at Buccaneers decides everything still open. Jesse trails Jay by 16.4 and needs Chuba Hubbard to clear it, against a Tampa defense sitting on Jay’s bench. Doug leads Justin by 0.2 in a game where both of them need Baker Mayfield. Mike needs 26.3 from Tetairoa McMillan, and Tyler needs Bryce Young to score about two and a half points to stay the league’s points leader.',
    publishedAt: '2026-11-30',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-12-miracles.jpg',
    coverAlt:
      'A lone player in silhouette kneels on one knee on an empty sideline, head bowed, under floodlights cutting through haze.',
    predictions: [
      {
        id: 'hubbard-clears-jay',
        claim: 'Chuba Hubbard scores more than 16.4 and Jesse beats Jay, five straight.',
        verdict: 'correct',
        resolvedWeek: 12,
        resolution: 'Hubbard ran for 198 yards and three touchdowns and scored 42.0. Jesse beat Jay by 25.6, five straight.',
      },
      {
        id: 'mayfield-to-egbuka',
        claim: 'Baker Mayfield throws Emeka Egbuka a touchdown tonight.',
        verdict: 'correct',
        resolvedWeek: 12,
        resolution: 'An eight-yarder right before halftime, Mayfield’s only touchdown of the night. Four points to Doug, the catch to Justin.',
      },
      {
        id: 'tyler-keeps-points-lead',
        claim: 'Tyler is still the league’s points leader at midnight.',
        verdict: 'correct',
        resolvedWeek: 12,
        resolution: 'Bryce Young gave him 24.2. Tyler finished the week on 1,702.6 to Chenell’s 1,680.6.',
      },
      {
        id: 'panthers-win-mnf',
        claim: 'Carolina wins in Tampa as the underdog and goes to 6-5.',
        verdict: 'correct',
        resolvedWeek: 12,
        resolution: 'Carolina won 38-20 in Tampa and went to 6-5. Four for four on the Monday.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. At some point this week Jay went into the free-agent pool, picked up the Tampa Bay Buccaneers defense, and then put it on his bench, where tonight it will spend three hours trying to tackle Chuba Hubbard for no points whatsoever. Chuba Hubbard is the last player Jesse has. Jesse trails Jay by 16.4.',
      },
      {
        type: 'paragraph',
        text: 'That is the whole Monday in miniature. Panthers at Buccaneers, 8:15 in Tampa, and six of you have somebody in it. Four matchups are technically still open, one of them is genuinely open, and the most consequential game in this league tonight is being played between the two lowest scores of the week.',
      },
      {
        type: 'paragraph',
        text: 'Carolina comes in 5-5 and on top of the NFC South, two games clear, after edging Baltimore 35-33 last week. Tampa Bay is 3-7 and still favored by about three at home, mostly because in week 7 it went to Charlotte and won 43-13. The total sits at 43.5, which for the managers who need a shootout is the betting market clearing its throat and looking at the floor.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized part, which I resent. Two rows are done, two more would need an act of God with a fantasy account, and two are where the evening actually lives.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Da Reigning Champ', topScore: 212.4, bottom: 'Tyler’s Talented Team', bottomScore: 143.8, note: 'Chenell has nobody. Tyler has Bryce Young.' },
          { top: 'Burrow My Burden', topScore: 158.9, bottom: 'Nix Pix a Puka Six', bottomScore: 109.6, note: 'Evan has nobody. Colin has Kenny Gainwell.' },
          { top: 'Dad Bod', topScore: 136.2, bottom: 'Mr. Anderson', bottomScore: 119.8, note: 'Jay has nobody. Jesse has Chuba Hubbard.' },
          { top: 'Soft Tissue Issues', topScore: 125.9, bottom: 'PKM Playmakers', bottomScore: 99.7, note: 'James has nobody. Mike has Tetairoa McMillan.' },
          { top: 'Bree’s Badass Boys', topScore: 90.9, bottom: 'All Bark, All Bite', bottomScore: 79.0, note: 'nobody left on either side' },
          { top: 'Nobody Knows', topScore: 67.6, bottom: 'Substation Superstars', bottomScore: 67.4, note: 'Doug has Baker Mayfield and Bucky Irving. Justin has Emeka Egbuka.' },
        ],
      },
      { type: 'heading', text: 'THE ONE FOR THE BUBBLE: Jay Leads Jesse By 16.4, And Jay’s Own Defense Is On The Other Side' },
      {
        type: 'paragraph',
        text: 'Jesse has one player left, Hubbard, projected at 16.0. ESPN has Jay finishing 0.4 ahead, which is not a forecast so much as a coin that has been asked to pick a side and refused. Hubbard needs 16.5 to win it outright, and 16.4 exactly gets you a tie, which I would personally pay to see. Last week he ran for 120 yards and two scores against Baltimore and gave Jesse 26.0.',
      },
      {
        type: 'paragraph',
        text: 'The stakes are lopsided in an interesting way. Jay is 8-3, and a win takes him to 9-3 and lets him spend the final week doing what he does best, which is nothing. Jesse came in 6-5 and seventh, the first team out, so tonight is the difference between taking a winning record into the last Sunday and taking 6-6 into it with his fingernails. And I am on the record: last Tuesday I wrote that Jesse beats Jay, five straight.',
      },
      {
        type: 'paragraph',
        text: 'Now, the defense. Jay picked up the Bucs D/ST this week, projected 7.9, and started Denver’s instead, which scored 9.0, so the decision itself was fine. What I can’t stop thinking about is the shape of it. Jay went out and acquired the exact unit whose job tonight is to stop his opponent’s last player, and then left it in the car with the windows cracked. Jay’s entire method all season has been standing in the right place. This week he’s standing in the right place holding a leash with nothing on the end of it.',
      },
      {
        type: 'paragraph',
        text: 'Jesse, for his part, played Josh Allen, projected 21.0, and got 5.5, and started Dalton Kincaid, who played this time and returned 2.3. I told him last week to pick up a second tight end. He didn’t, and the worst possible outcome for my advice happened, which is that it was technically unnecessary and practically correct. He’s alive anyway because Caleb Williams gave him 29.3 and Blake Corum 27.5, and because Hubbard has already carried him once this month.',
      },
      { type: 'heading', text: 'THE ONE NOBODY ELSE WILL WATCH: Doug Leads Justin By 0.2, And Both Of Them Need Baker Mayfield' },
      {
        type: 'paragraph',
        text: 'Doug 67.6, Justin 67.4. Those are the two lowest scores in the league this week, and they’re playing each other, which makes this the fantasy equivalent of two men fighting over the last folding chair at a funeral. Doug has Baker Mayfield, projected 17.5, and Bucky Irving, projected 19.5. Justin has Emeka Egbuka, projected 8.7, who catches passes from Baker Mayfield.',
      },
      {
        type: 'paragraph',
        text: 'Sit with how strange that is. Every time Mayfield finds Egbuka, both of them get paid, and a touchdown on that connection gives Doug four points and Justin six plus the yardage. Justin doesn’t need Egbuka to have a good night. He needs Egbuka to outscore Doug’s quarterback and Doug’s running back combined, which requires a game script where Tampa Bay throws every down to one man and that man is somehow the only person on the field. Colin, incidentally, is rooting for Kenny Gainwell to take Irving’s carries, so there’s a third manager in this backfield with an opinion.',
      },
      {
        type: 'paragraph',
        text: 'Justin’s Sunday needs to be read into the record. He started Brock Purdy, projected for zero, and Purdy scored zero, while Rome Odunze put up 23.7 on his bench. Last Tuesday I listed, among my open calls, Justin never again starting a player projected for zero, unbroken for another Sunday. It lasted until Sunday. Any one of Odunze’s points would have him leading this morning, and he’d be watching tonight with his feet up instead of with his whole face pressed against the glass.',
      },
      {
        type: 'paragraph',
        text: 'Here is why I care. I called Justin beating Doug, both to 3-9. And back in week 7 I called Doug finishing last in the standings without finishing last in points. If Doug holds tonight he goes to 4-8 and Justin to 2-10, and that week 7 call dies at about 11:30 p.m. with nobody watching but the two of them and me. Doug has the projections by 28.6. I have a column and a grudge.',
      },
      { type: 'heading', text: 'THE CAROLINA PASSING GAME HAS TWO JOBS' },
      {
        type: 'paragraph',
        text: 'Mike trails James 125.9 to 99.7 and needs Tetairoa McMillan, projected 11.1, to score more than 26.2. Mike went back to the airport gate this week and boarded two more flights, picking up Tommy DeVito and Mason Rudolph, and DeVito gave him 19.7 at quarterback, so the plane landed again, it just landed in the wrong city. Mike is 6-5 and holding the last playoff seat, and if McMillan doesn’t find a career night, he goes to 6-6 and into the final week with his boarding pass in his teeth.',
      },
      {
        type: 'paragraph',
        text: 'James leads without Ja’Marr Chase, who gave him 2.0 on a 19.6 projection, a week after giving him 5.6 on Monday night. Patrick Mahomes gave him 7.2 and Trevor Lawrence 16.4 on a 29.6 projection. He’s winning on Chris Rodriguez Jr. and Michael Mayer, both picked up this week, who combined for 37.6, which means James beat his own stars with two guys he found in the bin behind the store.',
      },
      {
        type: 'paragraph',
        text: 'Tyler needs Bryce Young to score more than 68.5 to beat Chenell, and I’m going to be honest with you, I am not watching for that. Chenell has nobody left and is sitting on 212.4: Rhamondre Stevenson for 40.0 and DeVonta Smith for 39.5, each on an 11.6 projection, Javonte Williams for 31.8, and Dak Prescott and Cam Ward starting at quarterback for her again, for 30.5 and 26.4. My call that Tyler beats Chenell is on the floor, and I’ll be on the floor next to it on Tuesday.',
      },
      {
        type: 'paragraph',
        text: 'But the second half of that call is alive, and it’s Bryce’s to keep. That 212.4 hauls Chenell to about 1,680.7 points on the season against Tyler’s 1,678.4, so Tyler needs Bryce Young to clear roughly two and a half points just to stay the league’s points leader. Every Bryce completion to McMillan helps Tyler and Mike at once, which makes Carolina’s passing game the only thing in this league currently doing two jobs for one salary.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Evan leads Colin 158.9 to 109.6, and Colin needs Kenny Gainwell, projected 8.0, to score more than 49.3. The Steelers defense gave Evan 29.0 on an 8.5 projection, and Mac Jones scored 21.8 on his bench while Geno Smith started and scored 15.5, the second straight week a quarterback on Evan’s bench has outscored the one in front of it. Colin started Bo Nix, who gave him 3.5, while Jacoby Brissett scored 16.4 on the bench, a week after Brissett scored 16.7 on that same bench, which makes him the most reliable thing Colin owns and the one he keeps furthest away. My call that Evan beats Colin needs Gainwell to stay a mortal, which I like.',
      },
      {
        type: 'paragraph',
        text: 'Bree leads Keshia 90.9 to 79.0 with nobody left on either side, and that’s final. Saquon Barkley gave Keshia 0.7 and Matthew Stafford 4.6, and Anthony Richardson Sr., added this week, scored 17.9 on her bench. Bree goes to 6-6, with C.J. Stroud’s 28.5 doing most of the lifting, and Keshia goes to 4-8.',
      },
      { type: 'heading', text: 'ON THE RECORD' },
      {
        type: 'paragraph',
        text: 'Calls, made with total confidence, to be read back to me tomorrow by the people they concern.',
      },
      {
        type: 'paragraph',
        text: 'Hubbard clears 16.4 and Jesse beats Jay, five straight. Jay will watch it happen with the defense that could have stopped it sitting on his bench, and that image is going to follow him into the final week like a dog he forgot he owned.',
      },
      {
        type: 'paragraph',
        text: 'Mayfield throws Egbuka a touchdown, the only six points in league history that will make two men groan and cheer at the same time. Tyler is still the points leader at midnight, by whatever Bryce Young gives him. And Carolina wins in Tampa as the underdog and goes to 6-5, because I went oh-for-two on last Monday’s game and a man has to win one eventually.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Jesse, root for Hubbard. Jay, root against him, and maybe go check your bench. Doug and Justin, you’re rooting for the same quarterback, so watch it together and see who flinches first. Mike, root for McMillan and also for Tyler, which you didn’t expect to do this year. The lab reopens Tuesday with the answers.',
      },
    ],
  },
  {
    slug: 'week-11-jesse-played-a-man-short',
    week: 11,
    title: 'Jesse Played A Man Short, And James Had A Spare In Storage',
    summary:
      'Jesse beat James with a tight end who was inactive and a defense that scored zero, while James lost with 19.9 points from Mike Evans sitting in his IR slot. Dak Prescott and Cam Ward both scored for Chenell in the same game. Jay is alone in first at 8-3, and Mike and Jesse are tied at 6-5 on opposite sides of the cut line with the simulation backing the wrong one.',
    publishedAt: '2026-11-24',
    published: true,
    coverImage: '/recaps/week-11.jpg',
    coverAlt:
      'A kicker and his holder in silhouette on a dark field, the ball rising away from them into floodlit haze.',
    author: BURNER,
    predictions: [
      {
        id: 'jesse-beats-jay',
        claim: 'Jesse beats Jay in week 12. Five straight, and Jay carries a magic number of one into the final week.',
        verdict: 'partial',
        resolvedWeek: 12,
        resolution: 'Jesse won, five straight. Jay carries no magic number into the final week, because he clinched anyway.',
      },
      {
        id: 'tyler-beats-chenell',
        claim: 'Tyler beats Chenell in week 12 and is still the league’s points leader afterward.',
        verdict: 'partial',
        resolvedWeek: 12,
        resolution: 'Chenell won by 44.4, but Tyler is still the points leader, by 22.0.',
      },
      {
        id: 'justin-beats-doug',
        claim: 'Justin beats Doug in week 12, and both of them go into the final week at 3-9.',
        verdict: 'wrong',
        resolvedWeek: 12,
        resolution: 'Doug won 115.2 to 84.3. Doug is 4-8 and Justin 2-10.',
      },
      {
        id: 'evan-beats-colin',
        claim: 'Evan beats Colin in week 12.',
        verdict: 'correct',
        resolvedWeek: 12,
        resolution: 'By 45.0, with the Steelers defense scoring two touchdowns off Colin’s quarterback.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Last Tuesday I spent an entire section of this column on Jesse, who had kept George Pickens and 38.0 points in a room marked injured, and I enjoyed every word of it. This week Jesse sent out a tight end who was declared inactive and a defense that scored exactly zero, played the whole week with two empty chairs at the table, and beat James by 14.8.',
      },
      {
        type: 'paragraph',
        text: 'James, meanwhile, had Mike Evans in his own injured reserve slot, where Evans scored 19.9 in Mexico City on Sunday night and every one of those points was filed, stamped and not counted. I have never had a joke handed back to me this fast. The lesson of week 11 is that nobody in this league gets to lecture anybody about the IR slot, least of all me, and that the man who did the least all week is now alone in first place.',
      },
      { type: 'heading', text: 'COWBOYS 51, TITANS 30 — Chenell Bought Both Quarterbacks Again' },
      {
        type: 'paragraph',
        text: 'Dak Prescott threw for 325 yards and four touchdowns, ran in a fifth, completed almost 85 percent of his passes, and gave Chenell 43.9 points, The Prime Specimen, Fantasy Nostradamus and The One Man Army in one afternoon. That makes nine touchdown passes in two weeks, which is a Cowboys record, and it came from a quarterback who has now carried her two Sundays running.',
      },
      {
        type: 'paragraph',
        text: 'Chenell’s other quarterback is Cam Ward, and Cam Ward plays for Tennessee, so while Dallas was hanging fifty-one on the Titans, the losing quarterback was also scoring for her, 26.2 of them. Last week she started the Titans’ quarterback and the kicker who beat him. This week she started both quarterbacks in the same game, which is no longer a hedge but a woman who has worked out that if you buy the whole casino you cannot lose at roulette. Javonte Williams caught one of Dak’s touchdowns and gave her 22.6, seven of her starters beat their projection for Slay Girl Slay, and she beat Doug by 34.4.',
      },
      {
        type: 'paragraph',
        text: 'CeeDee Lamb gave Jay 24.7 and the wide receiver crown, and Pickens caught a touchdown in Jesse’s actual lineup this time, where it counted. Evan had three players scattered across both sidelines and got 25.4 from all of them combined, less than Cam Ward produced for Chenell by himself while losing by three scores.',
      },
      { type: 'heading', text: 'BRONCOS 38, RAIDERS 24 — Evan Started Half Of This Game' },
      {
        type: 'paragraph',
        text: 'Jonah Coleman, a rookie, ran 24 times for 111 yards and three touchdowns and gave Evan 32.9 on a 17.8 projection, which is the running back crown. On the other sideline Fernando Mendoza threw for 267 yards and three touchdowns and scored 29.9 on Evan’s bench, which is The Understudy, in the second straight week Evan has kept him there. Evan started Geno Smith instead, who scored 25.4, which is the most respectable possible way to be wrong, and lost to Jay by 17.4 with 134.9, which is The Bad Beat.',
      },
      {
        type: 'paragraph',
        text: 'One of Mendoza’s touchdowns was a 68-yarder to Ashton Jeanty, and Jeanty belongs to Doug, who had him on the bench for 25.4 while Seth McGowan, projected 5.1 to Jeanty’s 11.9, started and returned 1.3. That swap is exactly the 24.1 that makes Doug The Bench Bum, and it means two managers in this league watched the same 68-yard touchdown from their own benches, one throwing it and one catching it, which is the closest Doug and Evan have ever come to a support group.',
      },
      { type: 'heading', text: 'TEXANS 26, COLTS 3 — Justin’s Entire Season, On A Thursday' },
      {
        type: 'paragraph',
        text: 'On Thursday night Houston held Indianapolis to a field goal, and the Texans defense gave Justin 19.0 and the defensive crown. In the same game Jonathan Taylor ran eleven times for 21 yards and gave Justin 4.7 against a 15.2 projection. Justin lost to Mike by 3.9, his best and worst players of the week canceling out on one field like a science fair volcano that just sort of sighs.',
      },
      {
        type: 'paragraph',
        text: 'I’ll say this for him. Had he played Rome Odunze instead of Emeka Egbuka, the best his roster allowed, he’d still have lost by two tenths of a point. C.J. Stroud threw three touchdowns in the same game and gave Bree 27.5, and she lost to Colin by 15.6, so Thursday was a night for doing your job and getting nothing for it.',
      },
      { type: 'heading', text: 'COMMANDERS 22, BENGALS 20 — Monday Night Took The Other Side Of Both My Bets' },
      {
        type: 'paragraph',
        text: 'Cincinnati led by one with 46 seconds left, Jayden Daniels drove Washington down the field, and a 26-yard field goal as time expired ended a five-game winning streak and both of my predictions about the game in a single swing of one leg. Ja’Marr Chase, who needed 122 yards for his thousand, caught five balls for 31.',
      },
      {
        type: 'paragraph',
        text: 'Chase gave James 5.6, and Chase Brown and Evan McPherson gave Jesse 16.1, which was the matchup. Joe Burrow threw for 300 yards and two scores and gave Evan 23.9, nowhere near the 30.0 he needed, and Daniels gave Doug 17.1 against the 51.4 he needed. Jesse spent the evening rooting for field goals and got a game-winning one, kicked by the wrong team.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'The organized part, which I resent having to do on a holiday week.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Da Reigning Champ', topScore: 166.3, bottom: 'Nobody Knows', bottomScore: 131.9, note: 'highest score of the week' },
          { top: 'Dad Bod', topScore: 152.4, bottom: 'Burrow My Burden', bottomScore: 134.9 },
          { top: 'Tyler’s Talented Team', topScore: 134.2, bottom: 'All Bark, All Bite', bottomScore: 89.7, note: 'largest margin of the week' },
          { top: 'Mr. Anderson', topScore: 126.5, bottom: 'Soft Tissue Issues', bottomScore: 111.7 },
          { top: 'Nix Pix a Puka Six', topScore: 114.3, bottom: 'Bree’s Badass Boys', bottomScore: 98.7 },
          { top: 'PKM Playmakers', topScore: 104.3, bottom: 'Substation Superstars', bottomScore: 100.4, note: 'closest game, lowest winning score' },
        ],
      },
      { type: 'heading', text: 'Jesse Played A Man Short. James Had A Spare In Storage.' },
      {
        type: 'paragraph',
        text: 'The medical part first, and flat. Dalton Kincaid didn’t practice all week, was listed doubtful on Friday, and was declared inactive on Sunday. I am qualified to observe that and nothing else, a distinction my insurer has underlined twice.',
      },
      {
        type: 'paragraph',
        text: 'What I am qualified to observe is the roster. Kincaid is the only tight end Jesse has, so a doubtful tag on Friday left him two choices: go and get another one, or start the doubtful one and hope. He hoped. Then the Vikings defense scored zero and Josh Allen gave him 16.2 on a 27.5 projection, so two of Jesse’s ten slots produced nothing and his quarterback produced about half.',
      },
      {
        type: 'paragraph',
        text: 'He won by 14.8. Chuba Hubbard gave him 26.0, Pickens 20.3, Caleb Williams 19.3, and David Montgomery, freshly back off injured reserve, 13.9. That’s four straight wins. In week 1 I wrote that Jesse had the most dangerous roster in this league and was its second-most dangerous manager, and this week he proved the first half of that sentence by actively ignoring the second.',
      },
      {
        type: 'paragraph',
        text: 'Now James. Evans had missed three games, was listed questionable, and was reported ready to return over the weekend. He played Sunday night, scored 19.9, and spent the whole evening in the IR slot. At flex, James started Jordyn Tyson, projected 9.1 to Evans’s 9.5, and Tyson scored 1.5. Swap the two and James wins by 3.6.',
      },
      {
        type: 'paragraph',
        text: 'I’ll be fair: a questionable receiver coming off three missed games isn’t a lock, and plenty of sensible people would have left him parked. But I wrote several hundred words last week about Jesse keeping a healthy receiver in the injured room, and James read it. I know he read it. He then did a version of the same thing and lost to the exact man I wrote it about, which is like reading a pamphlet about wasps and then sitting on a nest. Luther Burden gave him 2.3 on a 12.4 projection, and James fell from first to second, which is Free Fallin’. Last week I called him a coin that keeps landing on its edge. It landed. Tails.',
      },
      { type: 'heading', text: 'Tyler Took The Points Crown Back On Keshia’s Worst Afternoon' },
      {
        type: 'paragraph',
        text: 'Keshia lost by 44.5, which is The Public Execution, scored 89.7, which is The Dumpster Fire, and was also given The Mastermind, for starting the best lineup her roster allowed. Put those side by side and you have the cruelest thing a machine has ever written about anybody in this league: she did everything right, and right was 89.7.',
      },
      {
        type: 'paragraph',
        text: 'Matthew Stafford and Jordan Love were both on bye, so she started Joe Milton and got 6.3, and made eight roster moves trying to engineer her way around it, which is The Galaxy Brain. Jaylen Warren and Cam Skattebo combined for 8.2. I’m going easy, because she knows, and because a week ago she was knocking Colin out of first place. This week the calendar knocked her first.',
      },
      {
        type: 'paragraph',
        text: 'Tyler took full advantage. Travis Kelce caught two first-half touchdowns in his hundredth regular-season home game, a 34-7 win over Arizona, and gave him 22.4 and the tight end crown. Jared Goff threw two more in Detroit’s 31-21 win over Tampa Bay and gave him 24.4. With 134.2 on the week, Tyler is back on top of the league in points, 1,534.6 to James’s 1,525.9, after exactly one week in second.',
      },
      {
        type: 'paragraph',
        text: 'So my week 5 call, Tyler with the most points and no crown, is glowing, and my week 10 call, James outscoring Tyler, is in the next room looking pale. I made the second one to bet against the first, and it is going the way betting against yourself usually goes.',
      },
      { type: 'heading', text: 'Mike Keeps Winning With Whoever Is Standing Nearest' },
      {
        type: 'paragraph',
        text: 'Mike trailed Justin by 35.2 during the Sunday early games and won by 3.9 with the lowest winning score of the week, which is Sweatin’ It Out, The Photo Finish and The Cat Burglar: three awards for one ugly, beautiful, unrepeatable win.',
      },
      {
        type: 'paragraph',
        text: 'The quarterback situation needs to be read into the record. With Drake Maye on bye, Mike released Drew Lock for Jalon Daniels, then released Jalon Daniels for Josh Johnson, then released Shedeur Sanders for Kyle McCord, and started Johnson and McCord. Johnson gave him 12.7. McCord, projected 11.9, gave him 4.0. Mike is running his quarterback room like a man at an airport gate trying to get onto any flight that is leaving, and somehow every plane he boards lands in the playoffs.',
      },
      {
        type: 'paragraph',
        text: 'He’s the sixth seed with 1,137.6 points, the second-fewest in the league, and only Justin has fewer. In week 2, after Mike scored 55.4, I said he wouldn’t finish the season in last place. He is 6-5 and nobody below him can catch him, so I’m collecting that one nine weeks late and with real enthusiasm.',
      },
      { type: 'heading', text: 'Jay Is Alone In First, Which I Said, And Which I Will Keep Saying' },
      {
        type: 'paragraph',
        text: 'Jay scored 152.4, the second-highest total of the week, with Lamb at 24.7, Justin Herbert at 26.4 and Jahmyr Gibbs at 25.8 in Detroit’s sixth straight win. On Monday morning I wrote that he’d be alone at the top by midnight without doing anything that night except stand in the right place. Tee Higgins gave him 11.3. Jay stood there. He is the only manager in this league who does exactly what I say he’ll do, mainly because what I say he’ll do is nothing.',
      },
      {
        type: 'paragraph',
        text: 'The rest of the lab, briefly. Colin beat Bree with a lineup so evenly distributed that 13.3 separated his best starter from his worst, which is The Socialist. Doug picked up the Bears defense, got 18.0 from it in a 21-13 win over New Orleans, and took The Waiver Wire Wizard on the same afternoon he took The Bench Bum, like a man who wins the raffle and then leaves the ticket in his other jacket.',
      },
      { type: 'heading', text: 'THE PLAYOFF FORECAST' },
      {
        type: 'paragraph',
        text: 'Six places, two weeks. Doug and Justin are mathematically eliminated, the only certainty on this page, and they play each other on Sunday in the most important game nobody else will watch, because it decides my week 7 call that Doug finishes last without finishing last in points.',
      },
      {
        type: 'paragraph',
        text: 'Jay is 8-3 with a magic number of one, and ESPN gives him 100.0 percent, which sounds exactly like a clinch and is not one. He plays Jesse next, which is the problem. Behind him, James, Chenell and Colin are the 7-4 waiting room: two wins from a guaranteed place, all in control of their own fate, at 95.4, 97.5 and 89.9 percent. Chenell sits third with better odds than James in second, and I’d love to know what the machine has seen.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the collision. Mike and Jesse are both 6-5. Mike holds the sixth seed, the last ticket in; Jesse is seventh, the first team out. ESPN gives Mike 34.3 percent and Jesse 62.6. The simulation has looked at the same table and quietly concluded the opposite, the way a mechanic says your car sounds great and then writes something down. Jesse has scored 306.6 more points than Mike this season, Jesse plays Jay next and Mike plays James, and neither controls his own fate.',
      },
      {
        type: 'paragraph',
        text: 'Tyler is fifth at 6-5 with 83.1 percent, the most points in the league and no magic number, so even winning out doesn’t settle it without help. That is the most Tyler sentence a computer has ever produced.',
      },
      {
        type: 'paragraph',
        text: 'Below the line, Evan is 5-6 with the third-most points in the league and a 28.8 percent chance. He plays Colin, and that’s the game I’d watch. Bree is at 5.9 percent and Keshia at 2.4, and they play each other. Neither one is out. A 2.4 percent team is alive in precisely the way a lottery ticket is alive, and I have watched this league do stranger things on a Monday.',
      },
      {
        type: 'paragraph',
        text: 'Those are the numbers. They came from a machine that doesn’t care about any of you. The man reading them out is, after this week, 25 right, 17 wrong, two half-right and one void on the season, a record that includes a week 3 sentence that was wrong in both halves. Trust the machine. Enjoy me.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Six calls came due, from last Tuesday, from Monday morning and from September. Four landed: Jesse beat James, four straight, and the record score bought James exactly one week of momentum. Chenell beat Doug and ended his streak at two. Jay was 8-3 and on his own by midnight. And Mike, from week 2, does not finish last.',
      },
      {
        type: 'paragraph',
        text: 'On Monday I said Chase would get his 122 yards and reach 1,000. He got 31. I said Cincinnati would win by more than a touchdown and make it six straight, and they lost on a field goal as time expired. Two calls about one football game, both wrong, which is at least consistent.',
      },
      {
        type: 'paragraph',
        text: 'Still open: Evan making the playoffs, at 28.8 percent. Bree in the top four, now less a prediction than a candle in a window. Mike top four with the fewest points of anybody in it, currently sixth. Evan out-moving everybody, with James still ahead. Doug making forty-plus moves in a week, not yet. And Justin never again starting a player projected for zero, unbroken for another Sunday.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Four calls for week 12. Nobody in this league has a starter on bye this week, which I checked before writing a word, because a call the schedule has already made isn’t a call.',
      },
      {
        type: 'paragraph',
        text: 'Jesse beats Jay. Five straight, and Jay carries his magic number into the final week, which will be the first time all year he has had to do anything but stand there. Tyler beats Chenell and is still the points leader afterward, and yes, I am betting against a quarterback with nine touchdown passes in two weeks.',
      },
      {
        type: 'paragraph',
        text: 'Justin beats Doug, and both of them go into the final week at 3-9. And Evan beats Colin, because a man with the third-most points in the league is owed a Sunday, and I would like to be standing nearby when he collects it.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. Jesse, pick up a second tight end; they cost nothing and you can clearly afford one. James, look at the IR slot on Sunday mornings, I’m begging you. Jay, keep standing there. Everybody else, Thanksgiving is Thursday, and I’ll expect the leftovers to be handled with more care than most of your lineups.',
      },
    ],
  },
  {
    slug: 'week-11-seven-managers-one-football-game',
    series: 'miracles',
    week: 11,
    title: 'Seven Managers, One Football Game, And James Needs Ja’Marr Chase To Outrun A Kicker',
    summary:
      'Every live matchup in the league comes down to Bengals at Commanders. Jesse leads James by 4.3 with Chase Brown and Evan McPherson against Ja’Marr Chase, which decides whether James shares first place or watches Jay take it alone. Evan needs Joe Burrow to outscore Tee Higgins by 30. Doug needs 51.4 from Jayden Daniels. Keshia needs a tight end to beat a defense by 50.',
    publishedAt: '2026-11-23',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-11-miracles.jpg',
    coverAlt:
      'A lone figure in silhouette stands at the edge of an empty floodlit football field in heavy haze, arms folded, waiting.',
    predictions: [
      {
        id: 'jay-alone-at-8-3',
        claim: 'Jay is alone in first place at 8-3 by midnight. Higgins holds off Burrow for him, and Chase Brown and McPherson hold off Chase for Jesse.',
        verdict: 'correct',
        resolvedWeek: 11,
        resolution:
          'Jay won by 17.4, Jesse by 14.8, and Jay is alone at 8-3. He stood in the right place, as forecast.',
      },
      {
        id: 'chase-reaches-1000',
        claim: 'Ja’Marr Chase gets the 122 yards he needs and reaches 1,000 receiving yards tonight.',
        verdict: 'wrong',
        resolvedWeek: 11,
        resolution: 'Five catches for 31 yards. I was 91 yards short, which is roughly the length of my confidence.',
      },
      {
        id: 'bengals-six-straight',
        claim: 'Cincinnati wins by more than a touchdown and makes it six straight.',
        verdict: 'wrong',
        resolvedWeek: 11,
        resolution: 'Washington won 22-20 on a field goal as time expired and ended the streak at five.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Picture one football sitting on a tee in Landover, Maryland, and seven grown adults from this league each holding a piece of string tied to it, all pulling in different directions, none of them allowed to touch the ball. That is your Monday night, and it starts at 8:15.',
      },
      {
        type: 'paragraph',
        text: 'Every matchup in this league still breathing comes down to Bengals at Commanders. Not most of them. All four. Seven managers have someone in that game, and five of you have nobody anywhere, which makes you the only people in the league who get to enjoy it.',
      },
      {
        type: 'paragraph',
        text: 'Cincinnati comes in at 7-2 on a five-game winning streak, and in week 10 Joe Burrow threw for 409 yards and four touchdowns against Pittsburgh while Ja’Marr Chase caught 11 balls for 231. Washington is 3-5-1 and needs this one. The Bengals are favored by about six on the road, and the total sits around 53, which is the betting market quietly telling seven of you to cancel your evening plans.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized part, which I resent. Two rows are finished, two more would need something biblical, and the bottom two are where the evening lives.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Nix Pix a Puka Six', topScore: 114.3, bottom: 'Bree’s Badass Boys', bottomScore: 98.7, note: 'nobody left on either side' },
          { top: 'PKM Playmakers', topScore: 104.3, bottom: 'Substation Superstars', bottomScore: 100.4, note: 'nobody left on either side' },
          { top: 'Da Reigning Champ', topScore: 166.3, bottom: 'Nobody Knows', bottomScore: 114.9, note: 'Chenell has nobody. Doug has Jayden Daniels.' },
          { top: 'Tyler’s Talented Team', topScore: 131.2, bottom: 'All Bark, All Bite', bottomScore: 81.1, note: 'Tyler has the Commanders D/ST. Keshia has Chig Okonkwo.' },
          { top: 'Dad Bod', topScore: 141.1, bottom: 'Burrow My Burden', bottomScore: 111.0, note: 'Jay has Tee Higgins. Evan has Joe Burrow.' },
          { top: 'Mr. Anderson', topScore: 110.4, bottom: 'Soft Tissue Issues', bottomScore: 106.1, note: 'Jesse has Chase Brown and Evan McPherson. James has Ja’Marr Chase.' },
        ],
      },
      { type: 'heading', text: 'THE ONE FOR FIRST PLACE: Jesse Leads James By 4.3, And It’s A Running Back And A Kicker Against Ja’Marr Chase' },
      {
        type: 'paragraph',
        text: 'Last Monday James posted 226.4, the highest score this league has ever recorded, and walked around all week like a man who had personally invented the forward pass. This Monday he trails Jesse 110.4 to 106.1 with exactly one player left, and the entire franchise now rests on one wide receiver in one football game, which is either a great place to keep your eggs or exactly one basket.',
      },
      {
        type: 'paragraph',
        text: 'Jesse has Chase Brown projected at 13.2 and Evan McPherson at 8.0. James has Ja’Marr Chase at 21.1. ESPN has Jesse finishing 4.4 ahead, so James needs Chase to outscore Jesse’s two Bengals by more than 4.3, with all three wearing the same jersey on the same field in the same three hours.',
      },
      {
        type: 'paragraph',
        text: 'Which makes this the strangest rooting interest I’ve ever documented. When Cincinnati drives into the red zone, James wants a touchdown to Chase. Jesse wants Chase Brown to punch it in, and if he can’t, Jesse wants the drive to die at the eight-yard line so McPherson can trot out. Jesse is about to spend a Monday night actively hoping the most dangerous offense in football gets nervous near the goal line, and I’ve never respected a man’s commitment to a bit more.',
      },
      {
        type: 'paragraph',
        text: 'The stakes are not small. James and Jay both came in at 7-3. If Jesse holds, Jay goes to 8-3 alone, assuming Burrow doesn’t do something unholy for Evan, and James drops into a pile at 7-4 with Colin and Chenell, which is less a tie for second than a waiting room with bad magazines. If Chase delivers, James and Jay share first and the whole thing runs again next week.',
      },
      {
        type: 'paragraph',
        text: 'And I have a conflict of interest, because I am on the record. Last Tuesday I wrote that Jesse beats James this week, four straight wins, and that the record score lasts exactly one week as anybody’s idea of momentum. Tuesday settles it, but I would like it noted that James started Luther Burden, projected 12.4, who gave him 2.3, and that 10.1-point hole is more than twice the margin he’s now begging a wide receiver to close. Chase needs 122 yards tonight for his sixth straight 1,000-yard season, and James needs him to get every one of them.',
      },
      { type: 'heading', text: 'THE ONE WITH THE TEAM NAME: Jay Leads Evan By 30.0, And Evan Needs Burrow To Lift The Burden' },
      {
        type: 'paragraph',
        text: 'Evan named his team Burrow My Burden, and tonight the universe has decided to take that literally. He trails Jay 141.1 to 111.0 with one player left, Joe Burrow, projected at 29.0. Jay has one player left too. It’s Tee Higgins, projected at 13.8, who catches passes from Joe Burrow.',
      },
      {
        type: 'paragraph',
        text: 'Sit with how cruel that is. Evan needs Burrow to outscore Higgins by 30.0, and every time Burrow throws Higgins a touchdown, Evan gets four points and Jay gets six. The only clean path is another 409 and four scores with every one of them going to anybody but Higgins, ideally Chase, which makes Evan and James allies for one night. Neither of them asked for this.',
      },
      {
        type: 'paragraph',
        text: 'I’d feel worse for Evan if he hadn’t done the thing again. Fernando Mendoza, projected 17.6, scored 29.9 on Evan’s bench while Geno Smith, projected 17.1, scored 25.4 in the lineup. That’s 4.5 points from starting the lower projection, which in a 30-point deficit is a rounding error and in a man’s character is a pattern. Last week the projections backed Geno and I let it go. This week they backed Mendoza, by half a point, and Evan started Geno anyway, like a man who has found a restaurant he doesn’t like and keeps going back to prove something to the waiter.',
      },
      { type: 'heading', text: 'THE TWO THAT ARE NOT PLANS' },
      {
        type: 'paragraph',
        text: 'Doug trails Chenell 166.3 to 114.9 and needs Jayden Daniels to score more than 51.4. Daniels is projected for 23.2. For Doug, Washington’s quarterback doesn’t need a good game so much as a career, compressed into one evening, against a team that has won five straight. Chenell, meanwhile, has nobody left and is sitting on Dak Prescott’s 43.9 like a dragon on a pile of gold. I also said last week that Chenell beats Doug and ends his winning streak at two, and I’ll be over here not collecting on that until Tuesday, very visibly.',
      },
      {
        type: 'paragraph',
        text: 'Keshia trails Tyler 131.2 to 81.1. Her last player is Chig Okonkwo, projected at 7.8, whom she picked up this week for Kyle Pitts. Tyler’s last player is the Commanders D/ST, projected at 6.4, which tonight is being asked to tackle the Cincinnati Bengals. Keshia needs Okonkwo to outscore that defense by 50.1. Last week I called her the customs officer at the border of first place, opening everybody’s luggage. This week Jaylen Warren and Cam Skattebo combined for 8.2 on 27.5 projected, and the customs office is closed for renovations.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Colin leads Bree 114.3 to 98.7 with nobody left on either side, and that number isn’t moving again. Colin goes to 7-4. Jacoby Brissett, who was Colin’s entire emotional life a week ago, scored 16.7 on his bench this week and it does not matter at all, which is the most Jacoby Brissett sentence I’ve ever written. C.J. Stroud gave Bree 27.5, and Bree is going to be 5-6, which puts my call that she finishes in the top four on a life-support machine I am not qualified to operate.',
      },
      {
        type: 'paragraph',
        text: 'Mike leads Justin 104.3 to 100.4, also finished, and Mike goes to 6-5. Jonathan Taylor gave Justin 4.7 on a 15.2 projection, and Justin is 3.9 short. Justin is about to be 2-9, which is no longer a record so much as a tax bracket.',
      },
      {
        type: 'paragraph',
        text: 'One side quest for Tyler. James came into this week leading the league in points by 13.8. Tonight Tyler is up 25.1 on James for the week before a snap, so the points crown goes back to Tyler unless Chase outscores the Commanders D/ST by more than 11.3. James needs Chase for the matchup and Chase for the trophy he cares about privately. One receiver. Two jobs. No overtime pay.',
      },
      { type: 'heading', text: 'ON THE RECORD' },
      {
        type: 'paragraph',
        text: 'Calls, made with total confidence, to be read back to me tomorrow by the people they concern.',
      },
      {
        type: 'paragraph',
        text: 'Jay is alone in first place at 8-3 by midnight. Higgins does just enough to keep Evan out of reach, and Chase Brown and McPherson do just enough to keep James out of first. Jay will not have done anything tonight except stand in the right place, which is his entire method.',
      },
      {
        type: 'paragraph',
        text: 'Ja’Marr Chase gets his 122 yards and his 1,000 for the season. I’m calling both of these because I enjoy watching James read a paragraph that compliments his receiver and ruins his week at the same time.',
      },
      {
        type: 'paragraph',
        text: 'And Cincinnati wins by more than a touchdown and makes it six straight, because Washington needs this game and the Bengals have spent five weeks treating other people’s needs as a scheduling suggestion.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15 on ESPN. James, root for Chase. Jesse, root for field goals, which is a sentence no human has ever said with pride. Evan, root for Burrow to throw to literally anyone else. Doug and Keshia, leave the TV on, because miracles only visit houses where somebody’s still watching. The lab reopens Tuesday with the answers.',
      },
    ],
  },
  {
    slug: 'week-10-james-cut-the-man-who-broke-the-record',
    week: 10,
    title: 'James Scored 226.4 With A Running Back He Cut On Thursday',
    summary:
      'James posted the highest score in the history of this league, and the rookie who made it possible spent twenty-two hours of the week as a free agent because James released him. Chenell won by 109.4, the largest margin ever recorded. Keshia ended Colin’s share of first by 3.3. Five teams are 5-5 with three weeks left and two playoff spots between them.',
    publishedAt: '2026-11-17',
    published: true,
    coverImage: '/recaps/week-10.jpg',
    coverAlt:
      'A lone football player in side-profile silhouette sprints across an empty field through floodlit haze, the defenders far behind him in the mist.',
    author: BURNER,
    predictions: [
      {
        id: 'jesse-beats-james',
        claim: 'Jesse beats James in week 11. Four straight wins, and the record score lasts exactly one week as anybody’s idea of momentum.',
        verdict: 'correct',
        resolvedWeek: 11,
        resolution:
          'Jesse 126.5, James 111.7. Jesse did it with an inactive tight end and a defense '
          + 'that scored zero, and James lost with 19.9 sitting in his IR slot.',
      },
      {
        id: 'chenell-beats-doug',
        claim: 'Chenell beats Doug in week 11 and ends his winning streak at two.',
        verdict: 'correct',
        resolvedWeek: 11,
        resolution: 'Chenell 166.3, Doug 131.9. Dak Prescott scored 43.9 and the streak ended at two.',
      },
      {
        id: 'james-outscores-tyler',
        claim: 'James finishes the regular season with more points than Tyler.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Tyler beat him by 35.40 over the season. James finished fourth in points and second in the league, which is the trade he would have taken, but it is not what I said.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. At about nine o’clock on Wednesday night, James picked up a rookie running back from Kansas City named Emmett Johnson. On Thursday afternoon, after roughly nineteen hours of ownership and what I can only assume was a long, honest look in the mirror, he released him back into the wild for Chris Rodriguez Jr. On Friday afternoon he went and got him back, cutting Omarion Hampton to make room, like a man retrieving a sweater he’d donated to Goodwill and pretending nobody at the counter recognized him.',
      },
      {
        type: 'paragraph',
        text: 'On Sunday, Emmett Johnson scored 32.1 points in James’s lineup and James put up 226.4, which is the highest score anybody has ever recorded in this league. The most points in the history of the Lab Rats were assembled by a man who, at one point on Thursday, did not want any of them.',
      },
      { type: 'heading', text: 'CHIEFS 35, FALCONS 13 — The Free Agent Who Went Back To Work' },
      {
        type: 'paragraph',
        text: 'Kenneth Walker III was ruled out on Saturday with a groin injury, which put Johnson in line for his first NFL start in Atlanta. He ran 22 times for 101 yards and caught six balls for 70 more, two of them for touchdowns, while Patrick Mahomes went 22 of 35 for 348 yards and five scores. Mahomes gave James 45.42 and The Prime Specimen. Johnson gave him The Waiver Wire Wizard, an award the engine hands out for picking a man up this week and which, technically, James earned twice.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the part that belongs to Bree. Walker is on her roster, and when the Chiefs kicked off on Sunday he was still in her starting lineup, projected for zero and scoring exactly that. Saturday’s ruling was public a day before lock, which makes it a decision, though an expensive one only in principle: her best bench back scored 2.4 and she lost by 51.3. Bree made thirteen roster moves this week, which is The Galaxy Brain, and not one of them was dragging a man who wasn’t going to play out of a slot that was going to count. Thirteen swings. None at the ball sitting on the tee.',
      },
      { type: 'heading', text: 'BENGALS 38, STEELERS 18 — Evan’s Quarterback Spent Sunday Night Feeding James' },
      {
        type: 'paragraph',
        text: 'Joe Burrow threw for 409 yards and four touchdowns on Sunday night and gave Evan 43.16. That’s the good news, and it is the only good news in this section.',
      },
      {
        type: 'paragraph',
        text: 'Ja’Marr Chase caught eleven of those passes for 231 yards. Chase is James’s, which means that on the one night Evan had the best quarterback in the building, the man most responsible for that quarterback’s stat line was standing on the other side of Evan’s matchup collecting the wide receiver crown. Every one of those 231 yards counted twice in the matchup. Once for Evan. Once against him. Evan scored 140.4 and lost by 86.0, and I’ve been waiting six weeks to say what that means.',
      },
      { type: 'heading', text: '49ERS 46, COWBOYS 40 — Seven Of You Were In This Game And Two Watched It From The Bench' },
      {
        type: 'paragraph',
        text: 'In Dallas, Brock Purdy threw for 389 yards and three touchdowns, Christian McCaffrey piled up 221 yards from scrimmage and three scores of his own, and the 49ers led by nineteen in the fourth quarter. Then Dak Prescott threw five touchdowns and dragged Dallas close enough to try an onside kick, which failed. George Pickens caught eleven balls for 145 yards and three touchdowns. Deebo Samuel found the end zone twice, once on a 70-yard trick play.',
      },
      {
        type: 'paragraph',
        text: 'That one game reached seven rosters in this league. McCaffrey gave James 44.3 and the running back crown. Prescott gave Chenell 45.42, cleared his projection by 25.1, and took Fantasy Nostradamus. Purdy gave Justin 37.66, and Justin lost by 35.7 anyway, because in this league you can get the fourth-best quarterback score of the week and still be a footnote.',
      },
      {
        type: 'paragraph',
        text: 'Two more were paid in a currency they couldn’t spend. Deebo Samuel scored 24.4 on Jay’s bench, which is The Understudy, and Pickens scored 38.0 in Jesse’s injured reserve slot, which gets its own section further down. Jesse, I’m looking forward to it.',
      },
      { type: 'heading', text: 'CHARGERS 23, RAVENS 20 — Monday Night Answered Everybody, Mostly In The Negative' },
      {
        type: 'paragraph',
        text: 'The Chargers came into Baltimore without a win since week 16 of last season and left with one. Omarion Hampton ran 22 times for 105 yards and a touchdown, yes, the same Omarion Hampton James cut on Friday to re-sign the rookie, and Justin Herbert scrambled for 51 yards and a score of his own while sitting on Jay’s bench. Jacoby Brissett threw for 340 yards in his first start for the Ravens, and a Hail Mary to end it was knocked down. Baltimore has lost five straight.',
      },
      {
        type: 'paragraph',
        text: 'Colin needed 24.5 from Brissett and Zay Flowers to share first place. Brissett gave him 12.8, Flowers gave him 8.4, Flowers was stripped of the ball with 2:03 left, and Colin lost to Keshia by 3.3. Bree needed 54.3 from the Ravens defense and got 3.0. Justin needed 47.9 from Mark Andrews and got a perfectly lovely 12.2 of no use to anybody. And Derrick Henry gave Chenell 16.5 on ten carries for ten yards and two touchdowns, the single most efficient garnish in the history of food.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'The organized part. Two rows in here are now in the record book.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Soft Tissue Issues', topScore: 226.4, bottom: 'Burrow My Burden', bottomScore: 140.4, note: 'highest score in league history' },
          { top: 'Da Reigning Champ', topScore: 171.8, bottom: 'PKM Playmakers', bottomScore: 62.3, note: 'largest margin in league history' },
          { top: 'Mr. Anderson', topScore: 147.0, bottom: 'Substation Superstars', bottomScore: 111.3 },
          { top: 'Dad Bod', topScore: 146.1, bottom: 'Bree’s Badass Boys', bottomScore: 94.8 },
          { top: 'Nobody Knows', topScore: 133.1, bottom: 'Tyler’s Talented Team', bottomScore: 131.1, note: 'closest game of the week' },
          { top: 'All Bark, All Bite', topScore: 119.6, bottom: 'Nix Pix a Puka Six', bottomScore: 116.3, note: 'lowest winning score of the week' },
        ],
      },
      { type: 'heading', text: 'James Is The Most Successful Indecisive Person I Have Ever Studied' },
      {
        type: 'paragraph',
        text: 'Let me tell you what 226.4 looks like from the inside. Five starters went over thirty: Mahomes at 45.42, McCaffrey at 44.3, Trevor Lawrence at 33.78 in a 40-23 win in Tennessee, Johnson at 32.1 and Chase at 30.6. Seven starters beat their projection, which is Slay Girl Slay. Brock Bowers, projected for 12.4, contributed 2.8, the way a man contributes to a group gift by signing the card.',
      },
      {
        type: 'paragraph',
        text: 'And I have now watched James for ten weeks, and I’m ready to give a diagnosis. James is a man who does his homework, hands it in, asks for it back, crosses out the right answer, and then at the last possible moment writes the right answer in again, slightly larger. He picked up Johnson, dropped Johnson, and picked up Johnson, and the man he cut to do it ran for 105 yards on national television. This is not a manager. It is a coin that keeps landing on its edge.',
      },
      {
        type: 'paragraph',
        text: 'It has also put him in first place, 7-3 and the top seed, level with Jay on record and 87.5 ahead of him on points.',
      },
      { type: 'heading', text: 'Chenell Held The Record For Worst Beating Ever. She Has Now Given It Away.' },
      {
        type: 'paragraph',
        text: 'In week 8, Evan beat Chenell by 77.1, the largest margin anybody had ever recorded in this league. Two weeks later Chenell beat Mike by 109.4, which is The Public Execution and the new record, and I’d like you to appreciate the craftsmanship of that. She went out and found somebody to hand it to, with interest, like a woman regifting a fruitcake that has somehow gotten heavier.',
      },
      {
        type: 'paragraph',
        text: 'It was a genuinely ruthless lineup. Prescott at 45.42. Cam Ward, signed off waivers this week and started immediately, at 24.14. Isaiah Likely, who caught nine passes for 127 yards and a touchdown for the Giants on Thursday night, at 23.2 and the tight end crown. Cam Little, the Jacksonville kicker, at 16.0 and the kicker’s crown, and the Rams defense at 20.0. Chenell started the Titans’ quarterback and the kicker who beat the Titans by seventeen in the same game, and both of them paid, which is the kind of hedge that would get you fired from a bank and promoted in this league.',
      },
      {
        type: 'paragraph',
        text: 'Mike’s side of it I’ll take gently. Drake Maye left Munich on the first drive with an ankle injury, gave Mike 3.02 against a 27.9 projection, and took the rest of the lineup down with him to 62.3, which is The Dumpster Fire. There is an injunction that prevents me from going further and, for once, I think it is working. Starting him was correct. I roast bad methodology, not a subject who leaves the building on the opening possession.',
      },
      {
        type: 'paragraph',
        text: 'What I will say is that Mike is now the sixth seed, holding the last playoff spot with 1,033.3 points, which is 248 fewer than anybody else in the top six. In week 7 I predicted he’d finish top four with the fewest points of anybody in it, and he is currently a man in cargo shorts being shown to a table at a black-tie gala.',
      },
      { type: 'heading', text: 'Doug And Keshia Have Become A Customs Department' },
      {
        type: 'paragraph',
        text: 'Doug trailed Tyler by 29.8 during the Sunday early games and won by 2.0, which is Sweatin’ It Out and The Photo Finish in one envelope. Parker Washington caught seven balls for a career-high 152 yards in Tennessee and gave him 24.7 on a 12.6 projection. But the winning margin was arguably banked on Thursday night, when Jayden Daniels found Stefon Diggs for 32 yards and a touchdown with 57 seconds left to beat the Giants, and Daniels gave Doug 28.76. Tyler lost by two points. That one throw was worth more than that by itself.',
      },
      {
        type: 'paragraph',
        text: 'Tyler, for his part, started Bryce Young at 23.5 projected, got 8.1, and watched Aaron Rodgers score 19.6 on his bench from a lower projection. The numbers backed Young. But Tyler is no longer leading this league in points. He has 1,400.4. James has 1,414.2. He spent ten weeks as the best team not in first place, and now he’s just a team not in first place.',
      },
      {
        type: 'paragraph',
        text: 'Keshia, meanwhile, beat Colin by 3.3 with the lowest winning score of the week, which is The Cat Burglar, and started the best lineup her roster allowed, which is The Mastermind, and finished 1.2 from her projection, which is The Control Group. Matthew Stafford gave her 26.76 and Cam Skattebo 25.7. On Monday I said she was running customs at the border of first place, and on Monday night she stamped Colin’s passport and sent him back to 6-4. She’s 4-6 with two straight wins, Doug is 3-7 with two straight wins, and the bottom of this table has decided that if it isn’t going to the playoffs, it’s going to decide who does.',
      },
      { type: 'heading', text: 'Jesse Keeps His Best Player In A Room Marked Injured' },
      {
        type: 'paragraph',
        text: 'I promised this, so here it is. George Pickens missed week 9 with a hamstring, and on Tuesday Jesse moved him to injured reserve, which was reasonable. On Friday Pickens practiced in full and carried no injury designation into the weekend. On Sunday he scored three touchdowns and 38.0 points from the IR slot, where it counted for exactly as much as it would have in a drawer.',
      },
      {
        type: 'paragraph',
        text: 'It didn’t end there. Blake Corum scored 19.4 on the bench. Stefon Diggs scored 17.3 on the bench, including the late touchdown Doug’s quarterback threw to beat the Giants. DK Metcalf scored 14.4 on the bench. The engine calculates the gap between what Jesse played and what he could have played at 32.2, which is The Bench Bum, and that doesn’t even count Pickens.',
      },
      {
        type: 'paragraph',
        text: 'And Jesse won by 35.7. Chuba Hubbard ran for two touchdowns and caught five balls for 80 more in a 20-17 win in New Orleans and gave him 31.7, and the Vikings defense sacked Jordan Love eight times in Green Bay and gave him 23.0 and the defensive crown. In week 1 I wrote that Jesse had the most dangerous roster in the league and was its second-most dangerous manager. It remains the most accurate sentence I have ever published, and he’s won three straight proving it.',
      },
      {
        type: 'paragraph',
        text: 'His victim was Justin, who is 2-8 and, per ESPN, mathematically eliminated, the first team in the league to get there. I will note in his favor that Chicago was on bye and both of his Bears sat on the bench where they belonged. Justin started nobody projected for zero this week. It is a low bar. He cleared it cleanly, and I’m logging it.',
      },
      { type: 'heading', text: 'Jay Is 7-3 Because Of One Man, Again' },
      {
        type: 'paragraph',
        text: 'Jahmyr Gibbs went for 252 total yards and two touchdowns against New England in Munich and gave Jay 40.7, which was 28 percent of the score that beat Bree. That’s The One Man Army. Jay is 7-3 and the second seed, and every time I look at how he got there I find one player holding the whole thing up like the last good tent pole at a campsite in the rain.',
      },
      {
        type: 'paragraph',
        text: 'Evan is the other side of that coin. He scored 140.4, lost by 86.0, took The Bad Beat, and fell three places from fifth to eighth, which is Free Fallin’. Geno Smith gave him 5.92 on an 18.4 projection while Fernando Mendoza’s first NFL start sat on his bench at 13.92, but the projections backed Geno, so that one goes in the file marked bad luck rather than bad judgment. He has the third-most points in the league and is eighth, which suggests something he did in a previous life, and that it was quite bad.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Five calls came due. Three landed, two didn’t.',
      },
      {
        type: 'paragraph',
        text: 'I said Colin comes back and that Brissett and Flowers clear 24.5. They found 21.2. Keshia won by 3.3 and I was wrong. I said the Chargers would be 0-9 by midnight. They won the game. I was wrong about that too, and loudly, which is the house style.',
      },
      {
        type: 'paragraph',
        text: 'I said Derrick Henry would outscore Brissett. Henry scored 16.5 on ten yards, Brissett 12.8 on 340, and I was correct for reasons unrelated to football as it is commonly understood.',
      },
      {
        type: 'paragraph',
        text: 'Last week I said James would still be first at the end of week 10. Correct. And in week 4 I said Evan would score 130 or more and lose again before the season was out. He scored 140.4 and lost by 86.0. I’m collecting it with real sadness and no hesitation.',
      },
      {
        type: 'paragraph',
        text: 'The rest are open and some are aging like milk. Evan making the playoffs from 3-4: he’s eighth. Bree top four: she’s seventh. Evan out-moving everybody: James has forty acquisitions to his thirty-two. Tyler with the most points and no crown: as of this morning only the second half is true. The rest are still breathing.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Three calls for week 11. The byes are Atlanta, Cleveland, Green Bay, the Rams, New England and Seattle, and I read that list before writing a word, which is how I know Keshia and Mike both lose both of their starting quarterbacks this week and why I’m not making a call about either of their games. A call the schedule has already made is not a call.',
      },
      {
        type: 'paragraph',
        text: 'Jesse beats James. Jesse is losing Christian Watson and Zach Charbonnet to byes and James is losing nobody he starts, so the calendar is on James’s side and I am not. Three straight wins becomes four, and the highest score in league history buys James exactly one week of momentum.',
      },
      {
        type: 'paragraph',
        text: 'Chenell beats Doug and ends his winning streak at two. Doug has been good for a fortnight. Chenell just won a game by more than a hundred points.',
      },
      {
        type: 'paragraph',
        text: 'And James finishes the regular season with more points than Tyler. That makes me wrong about my own week 5 prediction, and I’m doing it on purpose, because a scientist who won’t bet against his own hypothesis is just a man defending a hunch. Tyler loses Bijan Robinson and Drake London to the Atlanta bye this week, which I noticed, and which is not why I’m saying it. I’m saying it because James has started dropping players just to feel something, and they keep coming back to him with thirty points.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. Bree, check the injury report on Saturday. Colin, it was 3.3 and a fumble, and I’m sorry. James, please stop releasing people. It’s unsettling the rest of the specimens.',
      },
    ],
  },
  {
    slug: 'week-10-colin-needs-a-quarterback-who-just-got-to-baltimore',
    series: 'miracles',
    week: 10,
    title: 'Colin Needs A Quarterback Who Got To Baltimore About A Week Ago',
    summary:
      'Ten managers are finished and two are still breathing, and both of them need the Ravens. Keshia leads Colin by 24.5 with nobody left, and Jacoby Brissett and Zay Flowers decide whether first place is a three-way tie at 7-3. Bree needs 54.3 from a defense. Justin needs 47.9 from Mark Andrews. Neither is a plan.',
    publishedAt: '2026-11-16',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-10-miracles.jpg',
    coverAlt:
      'A lone football player in silhouette sits hunched on an empty sideline bench under hazy floodlights in a deserted stadium, waiting.',
    predictions: [
      {
        id: 'colin-catches-keshia',
        claim: 'Colin comes back. Brissett and Flowers clear 24.5, and James, Jay and Colin are all 7-3 by midnight.',
        verdict: 'wrong',
        resolvedWeek: 10,
        resolution:
          'Brissett gave him 12.8 and Flowers 8.4, which is 21.2 against 24.5. Keshia won '
          + 'by 3.3 and Colin is 6-4.',
      },
      {
        id: 'henry-outscores-brissett',
        claim: 'Derrick Henry outscores Jacoby Brissett tonight, because Baltimore hands the ball to the man who knows where the building is.',
        verdict: 'correct',
        resolvedWeek: 10,
        resolution:
          'Henry 16.5, Brissett 12.8. Henry did it with ten yards on ten carries and two '
          + 'touchdowns, which is the most technically correct I have ever been.',
      },
      {
        id: 'chargers-0-9',
        claim: 'The Chargers are 0-9 by midnight.',
        verdict: 'wrong',
        resolvedWeek: 10,
        resolution:
          'The Chargers won 23-20, their first win since week 16 of last season, and are 1-8.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Twelve of you set lineups this week, and as of this morning ten of you are finished, which means ten of you have stopped being managers and quietly become spectators with opinions. The two who are still technically alive both need the Baltimore Ravens tonight, and the Baltimore Ravens have lost four in a row.',
      },
      {
        type: 'paragraph',
        text: 'It’s Chargers at Ravens, M&T Bank Stadium, 8:15 Eastern on ESPN. Los Angeles is 0-8 and has lost eleven straight going back to last season. Baltimore is 4-5 and starts Jacoby Brissett, acquired from Arizona after the week 9 loss to Jacksonville, which makes him the Ravens’ fourth starting quarterback in four games. Lamar Jackson is on injured reserve with a thumb injury. I own exactly one stethoscope and I bought it at a Halloween store, so I’ll be leaving that there.',
      },
      {
        type: 'paragraph',
        text: 'Baltimore is favored by four and a half and the total sits around 39, which is the betting market’s polite way of saying it expects two teams to spend three hours apologizing to each other. Only one matchup in this league genuinely hangs on that game. Everything else Baltimore touches tonight is either decided already or a dare.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized part, which I resent. Two rows are finished outright, three more have a leader nobody can reasonably catch, and the bottom row is the only real game left in the building.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Soft Tissue Issues', topScore: 226.4, bottom: 'Burrow My Burden', bottomScore: 140.4, note: 'nobody left on either side' },
          { top: 'Nobody Knows', topScore: 133.1, bottom: 'Tyler’s Talented Team', bottomScore: 131.1, note: 'nobody left on either side' },
          { top: 'Da Reigning Champ', topScore: 155.3, bottom: 'PKM Playmakers', bottomScore: 62.3, note: 'Mike has nobody. Chenell has Derrick Henry.' },
          { top: 'Dad Bod', topScore: 146.1, bottom: 'Bree’s Badass Boys', bottomScore: 91.8, note: 'Jay has nobody. Bree has the Ravens D/ST.' },
          { top: 'Mr. Anderson', topScore: 147.0, bottom: 'Substation Superstars', bottomScore: 99.1, note: 'Jesse has nobody. Justin has Mark Andrews.' },
          { top: 'All Bark, All Bite', topScore: 119.6, bottom: 'Nix Pix a Puka Six', bottomScore: 95.1, note: 'Keshia has nobody. Colin has Brissett and Zay Flowers.' },
        ],
      },
      { type: 'heading', text: 'THE ONE FOR A SHARE OF FIRST: Keshia Leads Colin By 24.5, And Colin’s Quarterback Just Unpacked' },
      {
        type: 'paragraph',
        text: 'Keshia is done at 119.6. Colin sits on 95.1 with two players left, Jacoby Brissett projected at 17.1 and Zay Flowers at 11.9, which is 29.0 against a gap of 24.5, and ESPN has Colin finishing 4.5 ahead. Out of the spreadsheet and into English: Colin needs a quarterback who has been in the building for about a week to throw to the one receiver everybody in the stadium knows he is about to throw to, and between them they can afford to come up short of their projections by four and a half points. Combined. All night.',
      },
      {
        type: 'paragraph',
        text: 'Here is why it matters more than the number. James and Jay both came into this week at 6-3 and both are on their way to 7-3, James because he cannot be caught and Jay because Bree would need a defense to do something I’ll get to in a minute. Colin was the third man at 6-3. If Brissett and Flowers get there, first place becomes a three-way tie at 7-3. If they don’t, Colin falls to 6-4, the table splits into two leaders and everybody else, and the person who does it to him is sitting at 3-6.',
      },
      {
        type: 'paragraph',
        text: 'Which is becoming Keshia’s entire personality, and I mean that as a compliment. In week 3 she handed the league leader his first loss before she’d won a game herself. Last Monday the man alone in first place needed his kicker to score 33.6 against Keshia, the kicker scored 8.0, and first place stopped being a private room. She is 3-6 and has apparently decided that if she can’t sit at the top of this league she will run customs at the border of it, opening everybody’s luggage. This week Matthew Stafford gave her 26.76 and Cam Skattebo gave her 25.7 on a 10.95 projection, and she is now one quiet Brissett evening away from stamping another 6-3 passport “denied.”',
      },
      {
        type: 'paragraph',
        text: 'Colin’s problem is partly his own letterhead. His team is named after Bo Nix and Puka Nacua. Bo Nix is on a bye, Puka Nacua is projected for nothing and sitting in cold storage, and so the franchise that bears both their names is finishing the week on the arm of a man who was an Arizona Cardinal on Halloween. Tyler Shough gave Colin 12.98 on a 21.24 projection, Woody Marks gave him 7.0 on 13.22, the Jaguars defense gave him 3.0, and none of it was a bad call on Sunday morning. It was a perfectly sensible lineup that got outscored by a Giants running back named Skattebo, which is the kind of sentence you only get to read in this league.',
      },
      {
        type: 'paragraph',
        text: 'The case for Colin is that Brissett has a real season behind him, 1,719 yards and 10 touchdowns in Arizona, and the opponent hasn’t won a football game since last season. The case against is that Baltimore has been outscored 84-10 after halftime across its last four games, so whatever Brissett is going to do, he probably needs to do it before the marching band comes out. Colin, root for a fast start. Keshia, root for the Ravens to keep doing exactly what they’ve been doing for a month.',
      },
      { type: 'heading', text: 'THE TWO THAT ARE NOT PLANS: Bree Needs 54.3 From A Defense, Justin Needs 47.9 From A Tight End' },
      {
        type: 'paragraph',
        text: 'Bree trails Jay 146.1 to 91.8, and her last remaining player is the Ravens D/ST, projected at 9.8. She needs 54.3 from it. For a fantasy defense to get there, Baltimore wouldn’t need to beat the Chargers so much as annex them: a stack of pick-sixes, a couple of safeties, and a Chargers offense that has managed seven touchdowns in eight games finally deciding to score a few, just for the wrong team.',
      },
      {
        type: 'paragraph',
        text: 'This is two weeks running that Bree has done nearly everything right and been handed a bill anyway. Last week C.J. Stroud threw five touchdowns for her and she lost by 22.1. This week Stroud gave her 27.44 and Kirk Cousins added 20.38, and she is still 54.3 behind. Bree isn’t trailing a manager so much as the specific square footage of whatever room he happens to be standing in.',
      },
      {
        type: 'paragraph',
        text: 'That room, this week, contains Jahmyr Gibbs scoring 40.7 in Jay’s lineup and Deebo Samuel scoring 24.4 on Jay’s bench, unbothered, like a man who brought a second dessert to a party that already had plenty.',
      },
      {
        type: 'paragraph',
        text: 'Justin trails Jesse 147.0 to 99.1 with Mark Andrews left, projected 5.4. He needs 47.9, nearly nine times the projection, from a tight end in a game the sportsbooks think produces about 39 points in total. The bright side is that Brock Purdy gave Justin 37.66 this week, one week after Purdy scored 30.28 on Justin’s bench, so the man has learned exactly one lesson and learned it precisely one week late, which in this league I am prepared to log as growth.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Doug leads Tyler 133.1 to 131.1, nobody is left on either side, and that 2.0 is never moving again. Tyler started Bryce Young, projected 23.53, who gave him 8.1, while Aaron Rodgers scored 19.62 on the bench from a lower projection. The numbers backed Young, so I won’t call it a blunder. Last Monday I said Tyler was a man who wins the raffle and then finds out the prize is a timeshare. He came into this week leading the league in points for at 1,269.2, and this week the timeshare trails Doug by two with nobody left to send in.',
      },
      {
        type: 'paragraph',
        text: 'Doug, for the record, is about to have won two in a row, with Parker Washington scoring 24.7 on a 12.64 projection. I don’t know what Doug changed. I suspect Doug doesn’t either, and I’ve decided not to ask in case it stops.',
      },
      {
        type: 'paragraph',
        text: 'James leads Evan 226.4 to 140.4 with nobody left on either side. Patrick Mahomes gave him 45.42, Christian McCaffrey 44.3, Trevor Lawrence 33.78, Emmett Johnson 32.1 and Ja’Marr Chase 30.6. That’s five starters over thirty, with Brock Bowers contributing 2.8 in the role of the guy who shows up after the dishes are done. Joe Burrow gave Evan 43.16, and Evan is 86.0 behind anyway.',
      },
      {
        type: 'paragraph',
        text: 'And Chenell leads Mike 155.3 to 62.3. Mike has nobody left and Chenell still has Derrick Henry, so whatever Henry does tonight is a garnish on a plate that was already cleared. Dak Prescott gave her 45.42. Drake Maye gave Mike 3.02 on a 27.85 projection, and the number is already saying everything I would.',
      },
      { type: 'heading', text: 'ON THE RECORD' },
      {
        type: 'paragraph',
        text: 'Calls, made with total confidence, to be read back to me tomorrow by the people they concern.',
      },
      {
        type: 'paragraph',
        text: 'Colin comes back. Brissett and Flowers find their 24.5 before the Ravens do their usual disappearing act after halftime, and by midnight James, Jay and Colin are all 7-3, glaring at each other across a first place that has become a waiting room.',
      },
      {
        type: 'paragraph',
        text: 'Derrick Henry outscores Jacoby Brissett, because when you’ve had a quarterback for a week, you hand the ball to the man who already knows where the building is. Yes, that makes Colin’s life harder. I’m making two calls, not one wish.',
      },
      {
        type: 'paragraph',
        text: 'And the Chargers are 0-9 by midnight. I take no pleasure in it. I take a small amount of pleasure in it.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Colin, light something. Keshia, root for punts. Bree and Justin, watch it anyway, because miracles mostly happen to the people who left the TV on. The lab reopens Tuesday with the answers.',
      },
    ],
  },
  {
    slug: 'week-9-bree-had-the-best-player-and-lost',
    week: 9,
    title: 'Bree Had The Best Quarterback And The Best Running Back And Lost By Twenty-Two',
    summary:
      'C.J. Stroud threw five touchdowns and Kenneth Walker ran for 34.3, and both of them belonged to a manager who went home with nothing. James took first place off the back of it. Justin scored 60.7 with three lineup slots that were never going to produce anything. And Doug finally won a football game.',
    publishedAt: '2026-11-11',
    published: true,
    coverImage: '/recaps/week-9.jpg',
    coverAlt:
      'A lone football player silhouetted walking off an empty floodlit field, helmet carried at his side.',
    author: BURNER,
    predictions: [
      {
        id: 'james-holds-first',
        claim: 'James is still in first at the end of week 10.',
        verdict: 'correct',
        resolvedWeek: 10,
        resolution:
          'He scored 226.4, the most anybody has ever scored here, and is 7-3 and the '
          + 'top seed, level with Jay on record and 87.5 ahead of him on points.',
      },
      {
        id: 'bree-top-four',
        claim: 'Bree finishes the regular season in the top four. The 142.4 loss is the worst thing that happens to her all year.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Bree finished eighth. And the 142.4 loss was not the worst thing that happened to her all year — that arrived in a tiebreaker on Monday night, which is somehow worse, because nothing was even being played.',
      },
      {
        id: 'justin-sets-lineup',
        claim: 'Justin does not start another player projected for zero this season.',
        verdict: 'wrong',
        resolvedWeek: 12,
        resolution: 'Brock Purdy, ruled out and projected for zero, started at quarterback in week 12 and scored zero. It held for two Sundays.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. On Sunday Bree started the highest-scoring quarterback in this league and the highest-scoring running back in this league, on the same roster, in the same afternoon.',
      },
      {
        type: 'paragraph',
        text: 'She scored 142.4 and lost by 22.1.',
      },
      {
        type: 'paragraph',
        text: 'That’s The Bad Beat, and it’s the most complete demonstration I have yet seen of the central cruelty of this format. You can do the hardest part of this correctly — own the two best players on the board and have the sense to start both of them — and still be handed nothing, because the schedule put you opposite the only man having a better week.',
      },
      { type: 'heading', text: 'TEXANS 44, CHARGERS 22 — The Best Quarterback Performance Of The Week Was Wasted' },
      {
        type: 'paragraph',
        text: 'Houston came off its bye and took the Chargers apart at SoFi. C.J. Stroud went 21 of 35 for 384 yards and five touchdowns, tying his career high, and added 20 on the ground before leaving with nine minutes still on the clock.',
      },
      {
        type: 'paragraph',
        text: 'Two of those scores went sixty-three yards. Tank Dell caught one in stride and Kayshon Boutte finished with four catches for 125 and two touchdowns of his own. It’s the kind of afternoon that wins a manager their week by itself.',
      },
      {
        type: 'paragraph',
        text: 'It was worth 46.36 to Bree, the best individual performance anybody had, which took The Prime Specimen and Fantasy Nostradamus for clearing his projection by 25.8. Kenneth Walker III added 34.3 and the running back crown from the same lineup.',
      },
      {
        type: 'paragraph',
        text: 'Eighty points from two men, both crowns, two awards, and a loss. I want that on the record before anybody tells me this game is fair.',
      },
      { type: 'heading', text: 'SAINTS 23, BROWNS 22 (OT) — Mike Found Him, Signed Him, And Left Him There' },
      {
        type: 'paragraph',
        text: 'Deshaun Watson was inactive, so Shedeur Sanders made his first start of the year in New Orleans. After a slow opening he found Denzel Boston twice for sixty yards apiece and then hit KC Concepcion from sixty-four for a score, finishing with two touchdown passes in a one-point overtime defeat.',
      },
      {
        type: 'paragraph',
        text: 'Mike had picked Sanders up off the wire that week, which won him The Waiver Wire Wizard for the 26.7 that followed. He also left him on the bench for every point of it, which won him The Understudy’s less flattering cousin and, more to the point, cost him the game. Mike lost to Doug by 11.5.',
      },
      {
        type: 'paragraph',
        text: 'Finding the right man on a Tuesday and then declining to play him on a Sunday is a very specific kind of self-harm, and it’s the third time this season somebody in this league’s done it.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'One organized paragraph. Note the bottom row, and then note that the gap between the top of this league and seventh place is currently one game.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Soft Tissue Issues', topScore: 164.5, bottom: 'Bree’s Badass Boys', bottomScore: 142.4, note: 'highest losing score of the week' },
          { top: 'Nix Pix a Puka Six', topScore: 145.3, bottom: 'Tyler’s Talented Team', bottomScore: 120.5 },
          { top: 'All Bark, All Bite', topScore: 129.9, bottom: 'Dad Bod', bottomScore: 104.4 },
          { top: 'Burrow My Burden', topScore: 128.6, bottom: 'Substation Superstars', bottomScore: 60.7, note: 'largest margin of the week' },
          { top: 'Mr. Anderson', topScore: 119.4, bottom: 'Da Reigning Champ', bottomScore: 117.3, note: 'closest game of the week' },
          { top: 'Nobody Knows', topScore: 116.3, bottom: 'PKM Playmakers', bottomScore: 104.9 },
        ],
      },
      { type: 'heading', text: 'James Is In First Place And He Got There By Beating The Best Team Of The Week' },
      {
        type: 'paragraph',
        text: 'James put 164.5 on Bree and took The Mastermind for a lineup that left only 0.7 unused anywhere on his roster. Brock Bowers took the tight end crown and Ka’imi Fairbairn the kicker’s, which is a sentence I never expected to write with any enthusiasm.',
      },
      {
        type: 'paragraph',
        text: 'He’s 6-3 and first, and it has been a genuinely strange route. Week 6 he ran a perfect lineup and swept four awards. Week 7 he started a defense that scored minus three and took The Dumpster Fire. Week 8 he dropped that defense and put 171.8 on the board. Week 9 he’s on top of the table.',
      },
      {
        type: 'paragraph',
        text: 'Jay and Colin are level with him at 6-3, Jay having lost to Keshia by 25.5 and Colin having beaten Tyler by 24.7. Tyler’s 5-4 with 1,269.2 points, which is eighty more than anybody else and still only good enough for fourth. I have stopped finding that funny and started finding it instructive.',
      },
      { type: 'heading', text: 'Justin Scored 60.7 And Three Of His Slots Were Never Going To Produce Anything' },
      {
        type: 'paragraph',
        text: 'Sixty point seven. That’s the second-lowest total anybody’s posted all season and it earned him four awards: The Dumpster Fire, The Public Execution for a 67.9 defeat, The Socialist for the 14.0 between his best starter and his worst, and The Bench Bum for the 43.2 he left behind.',
      },
      {
        type: 'paragraph',
        text: 'Here is where I have to be careful, because two of those empty slots weren’t his doing. Josh Jacobs was out. So was Deshaun Watson, which the Browns section above covers. Beyond that I would be practicing medicine, and I have been asked repeatedly not to.',
      },
      {
        type: 'paragraph',
        text: 'The third one is a different matter. Rico Dowdle was on bye. Not doubtful, not questionable, not a late scratch — scheduled, published, known to everybody with a calendar since August. And Brock Purdy sat on that bench scoring 30.3, which is The Understudy and which would have changed nothing about the result but a great deal about how this paragraph reads.',
      },
      {
        type: 'paragraph',
        text: 'Justin’s 2-7. I’m not going to kick a man who had two starters ruled out from under him. I am going to point out that the bye schedule is not an injury and has never surprised anybody.',
      },
      {
        type: 'paragraph',
        text: 'And here’s the detail that turns the whole thing from unlucky into a tragedy with paperwork. Bree made fifteen roster moves last week. Fifteen. That’s The Galaxy Brain, and it means she spent the week working the wire like a woman possessed, assembled the two best players in the league, started both, and got beaten by twenty-two anyway.',
      },
      {
        type: 'paragraph',
        text: 'Nobody has ever done more to deserve a result and come away with less. She’s 5-4 and sixth.',
      },
      { type: 'heading', text: 'Doug Won A Football Game' },
      {
        type: 'paragraph',
        text: 'I’ve written some version of a sad paragraph about Doug almost every week this season. He scored 172.8 and lost. He scored 127.2 and lost by 71.5. He’s spent two months putting respectable numbers on the board and watching them count for nothing.',
      },
      {
        type: 'paragraph',
        text: 'On Sunday he scored 116.3 — the lowest winning score of the week, which is The Cat Burglar — and beat Mike by 11.5. It’s his second win of the season and it arrived on one of his quieter afternoons, which is either poetry or mockery depending on how your week went.',
      },
      {
        type: 'paragraph',
        text: 'Jesse had the other good story. He trailed by 47.1 during the Sunday afternoon games and beat Chenell by 2.1, taking Sweatin’ It Out, The Photo Finish and The Control Group out of one comeback. Chenell fell three places to seventh for it, which is Free Fallin’, and Keshia beat Jay behind 42.18 from Jordan Love.',
      },
      { type: 'heading', text: 'Tyler Has Twelve Hundred Points And Fourth Place' },
      {
        type: 'paragraph',
        text: 'Colin beat Tyler 145.3 to 120.5 behind 28.0 from Puka Nacua and seven starters clearing their projections. That’s Colin’s sixth win and it puts him level with James and Jay at the top.',
      },
      {
        type: 'paragraph',
        text: 'For Tyler it’s a fourth defeat, and it leaves him on 1,269.2 points for the season — eighty clear of the next team and a hundred and fifty clear of the man currently in first. He’s fourth. In week 5 I predicted he’d finish with the most points in the league and not finish first, and every week since has been that prediction quietly filling in its own paperwork.',
      },
      {
        type: 'paragraph',
        text: 'Chenell’s the other one going the wrong way. She lost by 2.1 to a man who’d been 47.1 down and fell three places to seventh, which is Free Fallin’ and her second bad Sunday in a row after Evan put 77.1 on her in week 8. She was second a fortnight ago.',
      },
      {
        type: 'paragraph',
        text: 'Evan buried Justin by 67.9 and is 5-4, with the second-most points in the league and a record that still doesn’t reflect any of it. Colin had seven starters beat their projection, which is Slay Girl Slay, and Keshia got 42.18 out of Jordan Love — 32 percent of her entire score, which is The One Man Army — to take down Jay.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Monday night, one for three, which is a return to normal service after week 8 flattered me.',
      },
      {
        type: 'paragraph',
        text: 'I said Colin comes back and that Cook, Bass and Addison would find the 8.8 he needed. They found 33.5 between them, and Tyler is 5-4. That one landed.',
      },
      {
        type: 'paragraph',
        text: 'I said Chenell holds, and that Josh Allen, Dalton Kincaid and the Vikings defense wouldn’t outscore DJ Moore by 19.0. They managed it by 21.1, Jesse won by 2.1, and Chenell did not hold.',
      },
      {
        type: 'paragraph',
        text: 'And I said four teams would be tied at 6-3 by midnight — Jay, James, Colin and Chenell. Three of them are. Will Reichard didn’t score 33.6, which was the other half of that call and the half I was actually confident about, so I’d like partial credit that I know I’m not getting.',
      },
      {
        type: 'paragraph',
        text: 'Three longer-range calls are still open and all three are behaving. I said Evan makes the playoffs from 3-4; he’s 5-4 and climbing. I said Mike finishes top four with the fewest points of anybody in it; he’s 5-4 on 971.0, which is a hundred and fifty-five fewer than the next team up. And I said Doug finishes last without finishing last in points, which got considerably more interesting on Sunday when he won.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Three calls for week 10. The byes are Chicago, Denver, Philadelphia and Tampa Bay, and I have read that list before writing a word of this, as is now the house custom.',
      },
      {
        type: 'paragraph',
        text: 'James is still in first at the end of week 10. He’s there on merit, he just beat the best roster in the league to get there, and the two men level with him have both lost in the last fortnight.',
      },
      {
        type: 'paragraph',
        text: 'Bree finishes the regular season in the top four, and Sunday is the worst thing that happens to her all year. She owns the best quarterback performance of the week and the best running back performance of the week and she is 5-4. That’s a team being punished by arithmetic rather than by anything it did.',
      },
      {
        type: 'paragraph',
        text: 'And Justin doesn’t start another player projected for zero this season. Not because he’ll suddenly start winning — he’s 2-7 and that part is probably settled — but because there is a version of this where you stop handing the league free material, and I think he’s about to find it.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. Bree, I’m sorry. Everybody else, that could have been you and you know it.',
      },
    ],
  },
  {
    slug: 'week-8-burrow-broke-the-record-book',
    week: 8,
    title: 'Joe Burrow Put Up 54.5 And Broke My Record Book',
    summary:
      'Burrow threw five touchdowns and ran a sixth, which is the best performance in the history of this league — and my record book has spent three weeks insisting otherwise. Evan beat Chenell by the largest margin ever recorded. Bree won six awards with the lowest winning score ever recorded. Published late, and I explain myself inside.',
    publishedAt: '2026-11-11',
    published: true,
    coverImage: '/recaps/week-8.jpg',
    coverAlt:
      'A football player silhouetted against gold floodlights with both arms raised overhead, embers drifting around him.',
    author: BURNER,
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Before anything else, a correction, and it’s a humiliating one.',
      },
      {
        type: 'paragraph',
        text: 'You all know about my record book. Pen, drawer, the entire apparatus, a thing I have described on this page as the one object in my life that simply sits there being correct. What I didn’t know until this morning is that it’s been lying to every one of you since week 6.',
      },
      {
        type: 'paragraph',
        text: 'The instrument was reading the first thousand rows of the season and reporting its findings with total confidence. Everything after that it simply didn’t see. So the book has spent three weeks telling this league that the best individual performance in its history was Josh Allen’s 46.82 from week 2, while Drake Maye’s 47.46 sat outside the page, unread, in the dark.',
      },
      {
        type: 'paragraph',
        text: 'It’s fixed. And the reason I found it is that on Sunday Joe Burrow went out and did something the broken version refused to acknowledge at all.',
      },
      { type: 'heading', text: 'BENGALS 43, TITANS 36 (OT) — The Best Performance This League Has Ever Seen' },
      {
        type: 'paragraph',
        text: 'Burrow went 38 of 48 for 462 yards and five touchdowns, threw three interceptions while he was at it, and then ran in a ninth-yard scramble in overtime for a sixth score. Six touchdowns and four turnovers in one afternoon. The man played like a scientist who had stopped reading his own safety notices.',
      },
      {
        type: 'paragraph',
        text: 'That’s 54.48 for Evan, on a team called Burrow My Burden, and it’s now the best single performance in the history of this experiment by a margin of seven points. He also cleared his projection by 25.3, which took Fantasy Nostradamus, and he took The Prime Specimen on the way past.',
      },
      {
        type: 'paragraph',
        text: 'Two others were in that building. Tee Higgins caught ten balls for 155 yards and two scores, including the eighteen-yarder that tied it at 36 with 1:17 left, which is 32.5 and the receiver crown for Jay. Ja’Marr Chase added 25.6 for James. Evan also had Tony Pollard, a Titan, sitting on his bench, so he was collecting from the losing side as well.',
      },
      { type: 'heading', text: 'JAGUARS 42, COLTS 7 — Colin Signed This Defense On Tuesday' },
      {
        type: 'paragraph',
        text: 'Jacksonville forced three takeaways and turned the thing into a formality before halftime. Bhayshul Tuten ran for a career-high 104 yards and scored twice, once on a 39-yard run that made it 21-0 and once on a 25-yard screen on the last play of the third quarter. That’s 28.9 and the running back crown for Tyler.',
      },
      {
        type: 'paragraph',
        text: 'The defense scored 23.0, helped considerably by a 92-yard interception return that put them up 28-0 before the half. Colin had picked that defense up off the wire four days earlier, which is The Waiver Wire Wizard, and it was the best defensive performance anybody has had all season.',
      },
      {
        type: 'paragraph',
        text: 'Trevor Lawrence added 25.4 for James from the same game. Three managers, one blowout, and the one who went shopping for it on Tuesday got the most out of it.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'The organized paragraph. Both ends of it are records again, which is becoming a weekly event and is the reason my filing system gave out in the first place.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Burrow My Burden', topScore: 181.3, bottom: 'Da Reigning Champ', bottomScore: 104.2, note: 'largest margin ever recorded' },
          { top: 'Soft Tissue Issues', topScore: 171.8, bottom: 'All Bark, All Bite', bottomScore: 118.8 },
          { top: 'Mr. Anderson', topScore: 140.7, bottom: 'Nobody Knows', bottomScore: 87.5 },
          { top: 'Dad Bod', topScore: 139.5, bottom: 'Nix Pix a Puka Six', bottomScore: 128.5 },
          { top: 'Tyler’s Talented Team', topScore: 122.4, bottom: 'PKM Playmakers', bottomScore: 88.6 },
          { top: 'Bree’s Badass Boys', topScore: 95.5, bottom: 'Substation Superstars', bottomScore: 89.6, note: 'lowest winning score ever recorded' },
        ],
      },
      { type: 'heading', text: 'Evan Beat Chenell By More Than Anybody Has Ever Beaten Anybody' },
      {
        type: 'paragraph',
        text: '181.3 to 104.2. That’s 77.1, which is the largest margin in the history of this league, and it takes the record off a week 2 result that had stood since September.',
      },
      {
        type: 'paragraph',
        text: 'Chenell started Lamar Jackson, who was out and scored nothing against a 26.3 projection. I’m a doctor in roughly the way a cruise ship is a boat, so we’ll stop there — and I’m not going to pretend I know what the Baltimore injury report looked like when lineups locked, which means I’m not going to call it a mistake either.',
      },
      {
        type: 'paragraph',
        text: 'What I will say is that it landed on the worst possible week. Evan had the best quarterback performance in league history on the other side of it, and a zero in the superflex against that isn’t a bad day, it’s a formality. She took The Public Execution for it and dropped from second to fourth.',
      },
      {
        type: 'paragraph',
        text: 'Evan, for his part, is 4-4 and eighth. He owns the highest team score in league history, the largest margin in league history and the best individual performance in league history, and he’s got a losing record. I wrote almost this exact paragraph about him last week. It keeps being true and it keeps being funny.',
      },
      { type: 'heading', text: 'Bree Won Six Awards With The Worst Winning Score Ever Recorded' },
      {
        type: 'paragraph',
        text: 'Bree beat Justin 95.5 to 89.6. That 95.5 is the lowest winning score in the history of this league, which is the third time that record’s fallen this season and the second time in four weeks. The bar is subterranean and we keep bringing shovels.',
      },
      {
        type: 'paragraph',
        text: 'Then she took six awards out of it. The Cat Burglar for the lowest winning score, The Photo Finish for the closest game, Sweatin’ It Out for the 26.3 hole she climbed out of in the early games, The One Man Army because Kirk Cousins was 36 percent of her, The Control Group for finishing 0.4 off her projection, and The Mastermind for a lineup with nothing left behind.',
      },
      {
        type: 'paragraph',
        text: 'Six trophies for 95.5 points. That’s the single most decorated bad afternoon anybody has had here, and I want it understood that every one of those awards is deserved and that collectively they describe a man who found a twenty on the pavement.',
      },
      {
        type: 'paragraph',
        text: 'There’s a second record buried in that game. Bree’s 95.5 and Justin’s 89.6 add up to 185.04, which is the lowest combined score any matchup has ever produced here. Two teams spent a Sunday together and between them couldn’t reach what Evan managed on his own.',
      },
      { type: 'heading', text: 'Tyler Left Forty-Four Points On The Bench And Won Anyway' },
      {
        type: 'paragraph',
        text: 'Tyler beat Mike 122.4 to 88.6 while 44.1 points sat unused on his bench, which is The Bench Bum by a distance and the most anybody has stranded in a single week all year.',
      },
      {
        type: 'paragraph',
        text: 'Tyler Allgeier was 33.6 of it, against a projection of 7.1, which separately took The Understudy. Kyler Murray put up 24.9 on Keshia’s bench in the same spirit. Between them, two managers watched 58 points happen from the wrong side of the glass.',
      },
      {
        type: 'paragraph',
        text: 'Elsewhere, James put 171.8 on Keshia and won by 53.0 with six starters beating their projections, which is Slay Girl Slay. He also dropped the Carolina defense, the one that scored him minus three in week 7, and I’d like the laboratory to note that this is what learning looks like.',
      },
      {
        type: 'paragraph',
        text: 'Doug scored 87.5, the lowest in the league, made ten roster moves and lost by 53.3, which is The Dumpster Fire and The Galaxy Brain in one sitting. He’s 1-7. Jesse was the one who did it to him and is 3-5. Jay beat Colin and sits alone at the top on 6-2.',
      },
      { type: 'heading', text: 'What Else The Book Was Hiding' },
      {
        type: 'paragraph',
        text: 'Burrow is how I caught it, but he wasn’t the only casualty. Once the thing could see the whole season again, a second entry moved: most roster moves in a season went from 62 to 92. Thirty transactions had been sitting outside the page, which means the book had been understating the single most active manager in this league by a third.',
      },
      {
        type: 'paragraph',
        text: 'Drake Maye’s 47.46 from week 5 was in there too, unread the entire time. I stood on this page in week 5 and called it the best performance in the history of the league, which was true when I said it, and the record book spent the next three weeks quietly contradicting me to anybody who clicked through.',
      },
      {
        type: 'paragraph',
        text: 'I don’t enjoy any of this. A record book that’s wrong is worse than no record book, because no record book doesn’t tell you anything untrue with a straight face.',
      },
      { type: 'heading', text: 'The Rest Of It' },
      {
        type: 'paragraph',
        text: 'Jesse put 140.7 on Doug behind 31.6 from Josh Allen and is 3-5, which is the first time in about a month that sentence hasn’t come with an apology attached. James got 31.4 from Patrick Mahomes in the same week he dropped the defense that had been charging him money.',
      },
      {
        type: 'paragraph',
        text: 'Jay beat Colin 139.5 to 128.5 and sits alone at the top on 6-2, which cost Colin two places and Free Fallin’ with it. Colin’s consolation is that he’d signed the best defensive performance of the season four days earlier, so he’s hardly had a bad week — he’s had a bad opponent.',
      },
      {
        type: 'paragraph',
        text: 'Keshia took 118.8 into a 171.8 and lost by 53.0, which on most weekends is a respectable total and on this one was a rounding error. She also left Kyler Murray on her bench for 24.9, which on a 53-point defeat changes nothing except how it feels on Tuesday.',
      },
      {
        type: 'paragraph',
        text: 'Mike managed 88.6 against Tyler, Justin managed 89.6 against Bree, and between those two and Doug’s 87.5 this was the week the bottom of the league decided to hold a convention.',
      },
      {
        type: 'paragraph',
        text: 'And Chenell dropped from second to fourth on an afternoon where her superflex produced nothing at all. Six teams are now 5-3 behind Jay. The entire middle of this league is one result wide.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Monday night went three for three, which after the fortnight I’d been having felt like being handed something I hadn’t earned.',
      },
      {
        type: 'paragraph',
        text: 'I said Tyler comes back and that D’Andre Swift and the Bears defense would outscore Jason Myers and Emanuel Wilson by more than 3.1. They did it by 36.9. I said Bree holds and that Colston Loveland and Rome Odunze wouldn’t find the 24.6 Justin needed; they found 18.7, and Justin is 2-6.',
      },
      {
        type: 'paragraph',
        text: 'And then the one I want framed. For two straight weeks I’d picked a defense to outscore somebody and been beaten by double digits — the 49ers against Jayden Daniels, then the Cowboys against Tanner McKee. On Monday I said the Bears defense beats Jason Myers. The Bears defense scored 11.0. Myers scored 1.0.',
      },
      {
        type: 'paragraph',
        text: 'I would like to be clear that I have learned nothing from this and intend to keep doing it.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Now the part where I explain myself. This report is a week and a half late. Week 9 has already been played, which all of you know, because you played it.',
      },
      {
        type: 'paragraph',
        text: 'So there are no predictions at the bottom of this one. I could sit here and tell you with enormous confidence what’s about to happen in a week I have already watched, and I’d be right about all of it, and it would be worth precisely nothing. I voided a prediction in week 5 for being decided by a bye schedule. This would be considerably worse.',
      },
      {
        type: 'paragraph',
        text: 'The calls resume in the week 9 report, which is published alongside this one and is at least pointed in the right direction.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. The record book has been repaired and is under observation.',
      },
    ],
  },
  {
    slug: 'week-9-jay-needs-a-kicker-to-score-33-6',
    series: 'miracles',
    week: 9,
    title: 'Jay Needs His Kicker To Score 33.6, And Everybody Else Needs Josh Allen',
    summary:
      'Jay trails Keshia by 33.5 with only Will Reichard left. Tyler leads Colin by 8.8 and has nobody, while James Cook has scored in six straight games. Jesse owns Josh Allen and the Vikings defense on the same night and needs them to beat DJ Moore by 19.0. By midnight there could be four teams sharing first at 6-3.',
    publishedAt: '2026-11-09',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-9-miracles.jpg',
    coverAlt:
      'A lone kicker in silhouette stands over a ball in an empty, hazy indoor stadium, head bowed, waiting.',
    predictions: [
      {
        id: 'colin-catches-tyler',
        claim: 'Colin comes back. James Cook scores for a seventh straight game, Cook, Bass and Addison find the 8.8, and Tyler is 5-4.',
        verdict: 'correct',
        resolvedWeek: 9,
        resolution:
          'Cook, Bass and Addison combined for 33.5 against the 8.8 required. '
          + 'Colin won by 24.7 and Tyler is 5-4.',
      },
      {
        id: 'chenell-holds-jesse',
        claim: 'Chenell holds. Allen, Kincaid and the Vikings D/ST do not outscore DJ Moore by 19.0, and Jesse is 3-6.',
        verdict: 'wrong',
        resolvedWeek: 9,
        resolution:
          'They outscored him by 21.1. Jesse won by 2.1 from 47.1 down and is '
          + '4-5; Chenell fell three places.',
      },
      {
        id: 'four-at-6-3',
        claim: 'Will Reichard does not score 33.6, and four teams are tied at 6-3 by midnight: Jay, James, Colin and Chenell.',
        verdict: 'partial',
        resolvedWeek: 9,
        resolution:
          'Reichard scored 8.0, so that half held. But only three teams reached '
          + '6-3 — Chenell lost to Jesse by 2.1 and is 5-4.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Jay has spent the last seven days alone in first place, and tonight his entire defense of that position is Will Reichard. I don’t mean he needs Reichard to have a nice evening. I mean he trails Keshia by 33.5, Reichard is the only player he has left, and the kicking performance that saves him is the kind that gets its own documentary.',
      },
      {
        type: 'paragraph',
        text: 'Two games are finished, a third is finished in every sense but the paperwork, and three come down to Bills at Vikings, U.S. Bank Stadium, 8:15 Eastern on ESPN and ABC. Both teams are 6-1. Minnesota took its first loss last week against Detroit and starts Carson Wentz tonight because Kyler Murray is out with a hamstring injury. I got that off the official report, and reading it is the full extent of my medical training.',
      },
      {
        type: 'paragraph',
        text: 'Six of you have somebody in that building, and the rooting interests are knotted so tightly that Jesse is effectively playing against himself. He owns Josh Allen and he owns the Minnesota defense, so every Buffalo touchdown tonight arrives as good news and bad news for the same man at the same moment, which is the closest anybody in this league gets to a religious experience.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized portion, which I resent. The top three rows are done, and ESPN thinks two of the bottom three change hands before midnight.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Soft Tissue Issues', topScore: 164.5, bottom: 'Bree’s Badass Boys', bottomScore: 142.4, note: 'nobody left on either side' },
          { top: 'Burrow My Burden', topScore: 128.6, bottom: 'Substation Superstars', bottomScore: 60.7, note: 'Justin has Rico Dowdle, whose Steelers are on bye' },
          { top: 'Nobody Knows', topScore: 109.0, bottom: 'PKM Playmakers', bottomScore: 104.9, note: 'Mike has nobody. Doug has Justin Jefferson.' },
          { top: 'All Bark, All Bite', topScore: 129.9, bottom: 'Dad Bod', bottomScore: 96.4, note: 'Keshia has nobody. Jay has Will Reichard.' },
          { top: 'Tyler’s Talented Team', topScore: 120.5, bottom: 'Nix Pix a Puka Six', bottomScore: 111.8, note: 'Tyler has nobody. Colin has Cook, Bass and Addison.' },
          { top: 'Da Reigning Champ', topScore: 112.2, bottom: 'Mr. Anderson', bottomScore: 93.3, note: 'Moore vs Allen, Kincaid and the Vikings D/ST' },
        ],
      },
      { type: 'heading', text: 'THE ONE FOR A SHARE OF FIRST: Tyler Leads Colin By 8.8, And James Cook Has Scored In Six Straight' },
      {
        type: 'paragraph',
        text: 'Tyler is finished for the week with a lead of 8.8. Colin has James Cook projected 17.6, Tyler Bass at 10.1 and Jordan Addison at 9.2, which is 36.9 against a gap of 8.8, and ESPN has Colin finishing 28.2 ahead. Out of the spreadsheet and into English, Tyler needs three players to combine for less than one James Cook touchdown and the yards it took to get there, and Cook has found the end zone in six straight games.',
      },
      {
        type: 'paragraph',
        text: 'Tyler’s case is the Minnesota defense, which allows 13.3 points a game, and it’s a better case than it sounds until you work through it. Field goals belong to Colin too, so what Tyler actually needs is for Buffalo to march the length of the field, stall at the goal line and then miss the kick, all evening, against a Vikings defense that Tyler doesn’t own and Jesse does.',
      },
      {
        type: 'paragraph',
        text: 'Last Monday I said Tyler would come back on Mike, and the standings say he did. This week Jared Goff gave him 6.3 on a 24.3 projection, D’Andre Swift gave him 3.1 on 17.2, and he’s still sitting on 120.5 and a lead. That is Tyler’s entire career in one Sunday: two of his best players vanish from the experiment, the rest of the lineup covers for them, and he still ends up needing a miracle anyway. I’ve come to believe Tyler isn’t unlucky. Tyler is a man who wins the raffle and then finds out the prize is a timeshare.',
      },
      { type: 'heading', text: 'THE ONE WHERE JESSE ROOTS AGAINST HIMSELF: Chenell Leads By 19.0, And Jesse Owns Both Sides Of The Ball' },
      {
        type: 'paragraph',
        text: 'Chenell leads Jesse 112.2 to 93.3. She has DJ Moore still to come, projected 10.5. Jesse has Josh Allen at 23.2, Dalton Kincaid at 6.9 and the Vikings D/ST at 6.5, so his three need to outscore Moore by 19.0, and ESPN has Jesse winning by 7.1. Allen has thrown multiple touchdowns in every game he’s played this season, which is the whole argument for Jesse and a perfectly good one.',
      },
      {
        type: 'paragraph',
        text: 'Here is where it falls apart. A fantasy defense is graded partly on points allowed, so every Allen touchdown quietly takes something back from Jesse’s own defense. DJ Moore catches passes from Josh Allen, so every Allen-to-Moore completion pays both managers at once. The only play that is pure profit for Jesse is Allen to Kincaid, and every other snap of this game is a tax form he has to fill out in real time. Jesse has built a roster that cannot have a good night without also having a bad one, and I think he did it on purpose, because he is the kind of man who orders the salad and the fries and calls it balance.',
      },
      {
        type: 'paragraph',
        text: 'I’ve been here before, specifically. In week 5 I said Allen and Kincaid would find 24.7 for Jesse on a Monday, they didn’t, and I took that loss out loud. Tonight they need 19.0 plus whatever Moore does, with a defense in the same lineup trying to stop them. I am not going back to that well. I have been at the bottom of that well. Chenell, meanwhile, leads despite Gardner Minshew giving her 7.04 on a 14.6 projection, which is how the reigning champion wins: badly, and first.',
      },
      { type: 'heading', text: 'THE MIRACLE: Jay Needs Will Reichard To Score 33.6' },
      {
        type: 'paragraph',
        text: 'Keshia leads Jay 129.9 to 96.4 and has nobody left. Jay has Will Reichard, projected 10.3, and needs 33.6 from him, more than three times the projection, from a man whose job is to come on the field when the offense has already failed. For Reichard to get there, Minnesota would need to stop trying to score touchdowns entirely and simply keep wheeling him out like a vending machine that only dispenses three points at a time.',
      },
      {
        type: 'paragraph',
        text: 'How the league leader ends up here is worth a minute. In a league where you start two quarterbacks, Jay’s pair of J.J. McCarthy and Malik Willis combined for 12.10, with Willis at 4.82 on a 20.9 projection. Justin Herbert scored 13.42 on Jay’s bench by himself, alongside KC Concepcion’s 16.8. The projections backed Jay’s lineup, so I won’t call it reckless. I’ll just note that he’s 6-2 and managing like a man who heard the word “regression” and decided to go meet it in the parking lot.',
      },
      {
        type: 'paragraph',
        text: 'And it’s Keshia doing it to him. Jordan Love gave her 42.18, which is a number usually reserved for people who are winning the league rather than people at 2-6. In week 3 she handed the league leader his first loss before she’d won a game herself. Tonight she’s one implausible kicker away from doing it again, and I’m starting to think Keshia doesn’t care about the standings at all, only about who sits at the top of them.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Doug leads Mike 109.0 to 104.9, Mike has nobody left, and Doug still has Justin Jefferson to come, so this one cannot be caught and Doug is about to have his second win of the season. Mike started Drew Lock, who gave him 14.6, over Shedeur Sanders, who scored 26.68 on the bench. Lock carried the higher projection, so the call made sense on Sunday morning, and it still left 12.1 points in storage in a game he trails by about four. His Patriots defense scored minus one, which is a defense paying admission to its own game.',
      },
      {
        type: 'paragraph',
        text: 'James leads Bree 164.5 to 142.4 with nobody left on either side. Bree got 46.36 from C.J. Stroud and 34.3 from Kenneth Walker, posted the second-highest score of the week, and is about to lose by 22.1 to the only score above it. That is not a bad week. That is a good week that walked into the wrong room. Ja’Marr Chase gave James 26.5, and James is heading to 6-3.',
      },
      {
        type: 'paragraph',
        text: 'And Evan leads Justin 128.6 to 60.7. Justin started Deshaun Watson, projected for zero, and Rico Dowdle, whose Steelers are on bye, while Brock Purdy scored 30.28 on his bench. That is two lineup slots that were empty before a ball was snapped. Joe Burrow gave Evan 35.54, and Evan didn’t need him to.',
      },
      { type: 'heading', text: 'ON THE RECORD' },
      {
        type: 'paragraph',
        text: 'Calls, stated with total confidence, to be read back to me tomorrow by the people they’re about.',
      },
      {
        type: 'paragraph',
        text: 'Colin comes back. James Cook scores for the seventh straight game, the 8.8 is gone before halftime, and Tyler is 5-4 while holding the kind of point total that usually wins this league.',
      },
      {
        type: 'paragraph',
        text: 'Chenell holds. The hedge eats itself, Allen spends the night splitting his touchdowns between the wrong pockets, and Jesse’s three don’t clear DJ Moore by 19.0. Jesse is 3-6, and I’m going against ESPN to say it.',
      },
      {
        type: 'paragraph',
        text: 'And the loud one. Will Reichard does not score 33.6, and by midnight four teams are tied at 6-3: Jay, James, Colin and Chenell. First place stops being a seat and becomes a bench, and nobody on it will admit they’re sharing.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Tyler, root for punts. Jesse, pick a side and tell us which. Jay, light a candle for a kicker. Doug, enjoy the Jefferson highlights, because none of them are going to cost you anything. The lab reopens Tuesday with the answers.',
      },
    ],
  },
  {
    slug: 'week-8-one-kicker-decides-the-top',
    series: 'miracles',
    week: 8,
    title: 'One Kicker Decides Whether Jay Is Alone At The Top',
    summary:
      'Jay is 6-2 whatever happens in Seattle. Mike leads Tyler by 3.1 and ESPN says it flips, so a Seahawks kicker and a Bears defense decide whether Jay has company. Justin needs Colston Loveland and Rome Odunze to find 24.6 against a secondary nobody has thrown on. Doug needs a defense to outscore a quarterback by 39.3, and I am not taking that bet.',
    publishedAt: '2026-11-02',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-8-miracles.jpg',
    coverAlt:
      'A lone football player in silhouette stands on an empty field in floodlit haze, helmet hanging at his side, waiting.',
    predictions: [
      {
        id: 'tyler-catches-mike',
        claim: 'Tyler comes back. D’Andre Swift and the Bears D/ST outscore Jason Myers and Emanuel Wilson by more than 3.1, and Jay is alone at the top at 6-2.',
        verdict: 'correct',
        resolvedWeek: 8,
        resolution:
          'Swift and the Bears defense managed 37.9 against 1.0. Tyler won by '
          + '33.8 and Jay is alone at the top on 6-2.',
      },
      {
        id: 'bree-holds-justin-2-6',
        claim: 'Bree holds. Colston Loveland and Rome Odunze do not find the 24.6 Justin needs, and Justin is 2-6.',
        verdict: 'correct',
        resolvedWeek: 8,
        resolution: 'They found 18.7. Bree won by 5.9 and Justin is 2-6.',
      },
      {
        id: 'bears-dst-beats-myers',
        claim: 'The Bears D/ST outscores Jason Myers on Monday night.',
        verdict: 'correct',
        resolvedWeek: 8,
        resolution:
          'The Bears defense scored 11.0 and Myers scored 1.0 — my first win in '
          + 'three attempts at picking a defense over somebody.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. For two Mondays running I picked a defense to outscore a quarterback, lost both by double digits, and told you I had no ability to stop. Tonight the schedule has handed Doug that exact bet, the Seattle defense against Caleb Williams with 39.3 points riding on it, and I want it on the record before anything else in this post that I am not taking it. This is what growth looks like in a laboratory. It’s small, and it’s humiliating.',
      },
      {
        type: 'paragraph',
        text: 'One game is finished outright, two are finished in every sense but the paperwork, and three come down to Bears at Seahawks, Lumen Field, 8:15 Eastern on ESPN. Chicago is 5-2 and chasing a third straight win, Seattle is 4-3 and favored by three, and seven of you have somebody in it, which means most of this league is about to spend an evening rooting for the Chicago Bears and against them on alternating snaps.',
      },
      {
        type: 'paragraph',
        text: 'The building has a thesis of its own. Seattle leads the NFL in yards allowed and hasn’t let anybody throw for more than 176 yards in a game this season. Caleb Williams, meanwhile, has thrown for 300-plus with no interceptions in back-to-back starts. Something in those two sentences stops being true tonight, and three of you have money on which one.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'The organized paragraph, which I resent, as is tradition. Three rows are done, the bottom three are alive, and the very last one is ESPN’s pick to change hands before midnight.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Burrow My Burden', topScore: 160.5, bottom: 'Da Reigning Champ', bottomScore: 104.2, note: 'Chenell has nobody. Evan has Smith-Njigba.' },
          { top: 'Soft Tissue Issues', topScore: 156.7, bottom: 'All Bark, All Bite', bottomScore: 118.8, note: 'Keshia has nobody. James has Burden.' },
          { top: 'Dad Bod', topScore: 139.5, bottom: 'Nix Pix a Puka Six', bottomScore: 128.5, note: 'nobody left on either side' },
          { top: 'Mr. Anderson', topScore: 124.8, bottom: 'Nobody Knows', bottomScore: 85.5, note: 'Caleb Williams vs the Seahawks D/ST' },
          { top: 'Bree’s Badass Boys', topScore: 95.5, bottom: 'Substation Superstars', bottomScore: 70.9, note: 'Bree has nobody. Justin has Loveland and Odunze.' },
          { top: 'PKM Playmakers', topScore: 87.6, bottom: 'Tyler’s Talented Team', bottomScore: 84.5, note: 'Myers and Wilson vs Swift and the Bears D/ST' },
        ],
      },
      { type: 'heading', text: 'THE ONE FOR FIRST PLACE: Mike Leads Tyler By 3.1, And ESPN Says It Flips' },
      {
        type: 'paragraph',
        text: 'PKM Playmakers 87.6, Tyler’s Talented Team 84.5. Mike has Jason Myers, Seattle’s kicker, projected 9.2, and Emanuel Wilson at 6.4. Tyler has D’Andre Swift at 13.1, carrying the Chicago backfield alone with Kyle Monangai ruled out, and the Bears defense at 8.0, and ESPN has Tyler finishing 2.4 ahead. Mike went to the wire for a Seattle kicker and Tyler for a Chicago defense, so this is two men who bought tickets to the same game and are sitting in opposite end zones refusing to make eye contact.',
      },
      {
        type: 'paragraph',
        text: 'And it decides the top of the table. Jay finished his week at 139.5 against Colin and is 6-2 whatever happens tonight. If Mike holds, he’s 6-2 right alongside him. If Tyler comes back, Jay is alone in first and as many as six teams are stacked at 5-3 underneath him, so the shape of the entire standings hangs on whether a man who kicks for a living has a nice evening.',
      },
      {
        type: 'paragraph',
        text: 'The rooting in this one is genuinely deranged. Tyler needs Seattle’s drives to die, and Mike needs them to die about thirty yards from the end zone, which means on every Seahawks third down both men are screaming for the same incompletion and only one of them is happy when the field goal unit jogs out. Sam Darnold has been intercepted in each of his last five games. Tyler, that is the only number in this post you need, so print it out and put it on the fridge.',
      },
      {
        type: 'paragraph',
        text: 'Now, Tyler’s bench. Tyler Allgeier went for 33.6 on Sunday on a 7.1 projection and never left cold storage. Nobody starts a 7.1, but Tyler walked in with the most points in the league and a 4-3 record, and now trails by 3.1 while sitting on 33.6. I no longer think this is luck. I think Tyler is the guy who’s the funniest person at the dinner party and still somehow goes home alone.',
      },
      {
        type: 'paragraph',
        text: 'Mike, meanwhile, is the most efficient survivor I’ve ever studied. He is 5-2 on the fewest points of anybody above .500, and tonight his method is laid out in full: a 3.1-point lead, a kicker, and a running back whose backfield gets Charbonnet and Price back on the same night. That’s not a fantasy roster. That’s a man defending his house with a fire extinguisher and a strongly worded letter, and I wouldn’t bet against the letter.',
      },
      { type: 'heading', text: 'THE MIRACLE: Justin Needs Two Bears Pass Catchers To Find 24.6 Against A Secondary Nobody Throws On' },
      {
        type: 'paragraph',
        text: 'Bree’s Badass Boys 95.5, Substation Superstars 70.9. Bree is finished for the week, Kirk Cousins handed her 34.2 on Sunday, and she can go to bed whenever she likes. Justin has Colston Loveland projected 9.4 and Rome Odunze at 7.7, which is 17.1 against a deficit of 24.6, so the two of them need to beat their projections by 7.5 combined against a secondary that has not let a single team throw for 177 yards all year. Realistically that means a touchdown apiece, with Luther Burden and the league’s top rushing offense at the same trough.',
      },
      {
        type: 'paragraph',
        text: 'There’s a case. Loveland has gone for at least 65 yards and a touchdown in each of his last two games, and after a neck issue put him on Friday’s report he practiced in full Saturday and carries no designation. But Justin is 2-5 in large part because Sunday keeps happening to him before Monday gets a chance. Jonathan Taylor went for 4.7 on a 14.3 projection, and Justin now needs Chicago’s passing game to bail him out of an Indianapolis problem, which is a lot to ask of a franchise that has historically struggled to bail out its own.',
      },
      { type: 'heading', text: 'THE ONE I’M NOT TOUCHING: Doug Needs The Seattle Defense To Outscore Caleb Williams By 39.3' },
      {
        type: 'paragraph',
        text: 'Mr. Anderson 124.8, Nobody Knows 85.5. Jesse has Caleb Williams projected 18.1. Doug has the Seahawks D/ST at 7.7, and needs that defense to outscore Jesse’s quarterback by 39.3, against a man who hasn’t thrown an interception in his last two starts. For Seattle to do that, its defense would need to start scoring touchdowns at a rate usually reserved for the offense, while Williams spends the evening throwing exclusively to the wrong team.',
      },
      {
        type: 'paragraph',
        text: 'Two weeks ago this was the exact shape of bet I made in public, with the 49ers against Jayden Daniels. Last week I made it again with the Cowboys against Tanner McKee. Both times the quarterback won by double digits, and both times I signed off promising to learn nothing. Tonight I am declining. Doug, who is 1-6 with more points than three teams above him, has my every good wish, and if Seattle pulls it off I will be forced to examine everything I have ever believed.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Jay leads Colin 139.5 to 128.5 with nobody left on either side, so that’s the number they take into Tuesday. Tee Higgins gave Jay 32.5. Colin, with Tyler Shough on bye, started Jacoby Brissett and got 4.5 on a 19.4 projection. Last week I said I would say nothing about Colin’s quarterback this week, and I would like credit for how much restraint the rest of this paragraph is taking.',
      },
      {
        type: 'paragraph',
        text: 'James leads Keshia 156.7 to 118.8, Keshia has nobody left, and James still has Luther Burden on the field for 10.8 he doesn’t need. Patrick Mahomes gave him 31.4, and he quietly dropped the Carolina defense that charged him three points last week, which is the first of his many, many transactions I’d describe as a mercy. Keshia started the right quarterback, Jordan Love for 28.5, and is about to lose by nearly 38 anyway, which is the most Keshia sentence I’ve written all season.',
      },
      {
        type: 'paragraph',
        text: 'And Evan leads Chenell 160.5 to 104.2 with Jaxon Smith-Njigba, the NFL’s leading receiver, still to come and not remotely needed. Joe Burrow scored 54.5 in Cincinnati’s 43-36 overtime win over Tennessee, which is more than Drake Maye’s 47.46 from week 4, the figure I called the best performance in league history. Two records in two weeks for a man who was 2-4 coming into last week, and my call that Evan makes the playoffs suddenly looks like the sanest thing I’ve written.',
      },
      { type: 'heading', text: 'WHAT I THINK HAPPENS' },
      {
        type: 'paragraph',
        text: 'On the record, to be read back to me tomorrow by people who have clearly been waiting for it.',
      },
      {
        type: 'paragraph',
        text: 'Tyler comes back. Darnold throws an interception for the sixth game running, Swift grinds out enough against a defense that hasn’t allowed a 100-yard rusher in thirty-six straight games, and Tyler finds the 3.1. Mike and Tyler are both 5-3 by midnight, and Jay is alone at the top, where he will be insufferable.',
      },
      {
        type: 'paragraph',
        text: 'Bree holds. Loveland and Odunze have perfectly respectable nights, Seattle’s secondary does what it has done all season, and Justin is 2-6.',
      },
      {
        type: 'paragraph',
        text: 'And the loud one, because I have learned something but not much. The Bears defense outscores Jason Myers. Yes, I’ve gone from picking defenses over quarterbacks to picking a defense over a kicker, which is a man who keeps losing at chess challenging a toddler to checkers. I’m aware, and I’m doing it anyway.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Tyler, root for the interception. Mike, root for the drive to stall at exactly the right yard line. Justin, root for Caleb Williams like it’s a family matter. Doug, if a miracle shows up, tell it I said hello. The lab reopens Tuesday with the answers.',
      },
    ],
  },
  {
    slug: 'week-7-it-took-twelve-days',
    week: 7,
    title: 'I Said Bring It Back To Me In January. It Took Twelve Days.',
    summary:
      'Evan scored 198.7, the highest total in the history of this league, and killed a prediction I made two weeks ago with a flourish I did not appreciate. James started a defense that scored minus three. Justin won with the lowest winning score ever recorded. And Jay is back on top of the table a week ahead of schedule.',
    publishedAt: '2026-10-27',
    published: true,
    coverImage: '/recaps/week-7.jpg',
    coverAlt:
      'A football player silhouetted in mid-air, fully extended and rim-lit in gold against the blown-out glare of stadium floodlights.',
    author: BURNER,
    predictions: [
      {
        id: 'evan-makes-playoffs',
        claim: 'Evan makes the playoffs from 3-4.',
        verdict: 'correct',
        resolvedWeek: 13,
        resolution:
          'From 3-4 to the fifth seed, and he got there on total points in a four-way tie. The best call I have made all year, and I would love to tell you I saw the mechanism.',
      },
      {
        id: 'mike-top-four',
        claim: 'Mike finishes in the top four with the fewest points of any team in it.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Mike finished seventh with the fewest points of anybody who won seven games, which is the second half of that sentence attached to the wrong half of the table.',
      },
      {
        id: 'doug-last-not-in-points',
        claim: 'Doug finishes last in this league and does not finish last in points scored.',
        verdict: 'wrong',
        resolvedWeek: 12,
        resolution: 'Doug beat Justin in week 12 and is 4-8 to Justin’s 2-10, so Doug cannot finish last.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Two weeks ago I told you that Keshia’s 191.3 would stand as the highest score anybody posts this season. I remember being pleased with the line. I signed off by inviting you to write it down and bring it back to me in January.',
      },
      {
        type: 'paragraph',
        text: 'It took twelve days.',
      },
      {
        type: 'paragraph',
        text: 'Evan scored 198.7 on Sunday. That’s the highest total any team has ever posted in this league, it beat the old record by 1.2, and it was done by a man who came into the week 2-4 and has spent this entire season being the punchline of a joke about bad luck.',
      },
      {
        type: 'paragraph',
        text: 'I’d like to move on quickly, but we can’t, because the way he did it is worse.',
      },
      { type: 'heading', text: 'BENGALS 35, RAVENS 13 — Cincinnati Scored Thirty-Five Unanswered And Four Of You Were In The Building' },
      {
        type: 'paragraph',
        text: 'Baltimore led 13-0 at halftime. Cincinnati then outscored them 35-0 the rest of the way, which is less a comeback than a change of management. Joe Burrow went 22 of 30 for 292 yards and four touchdowns, and sixteen of those completions came after the break.',
      },
      {
        type: 'paragraph',
        text: 'Burrow is Evan’s quarterback, on a team called Burrow My Burden, and he delivered 36.88 and the quarterback crown. I’ve been waiting six weeks for that sentence to be available to me and I want you all to know I enjoyed it.',
      },
      {
        type: 'paragraph',
        text: 'The other side of that game was a demolition of Chenell’s afternoon. Derrick Henry was held to 5.4 against a 17.4 projection. Tyler Huntley — the man Chenell plucked off the wire in week 5 and rode to a league record — was sacked four times and gave her 18.12. Her entire Baltimore operation went down in one evening and she won anyway, which we’ll get to.',
      },
      {
        type: 'paragraph',
        text: 'Tee Higgins went for 148 yards and a score, worth 23.8 to Jay. Ja’Marr Chase added a touchdown and 14.7 for James. Four managers in one football game, and the two who had Bengals are first and eighth.',
      },
      { type: 'heading', text: 'DOLPHINS 28, JETS 25 — The Argument On The Sideline Was About Keshia’s Week' },
      {
        type: 'paragraph',
        text: 'Miami won its first game of the season at MetLife, and New York’s comeback stalled three points short. Geno Smith went 23 of 30 for 287 yards and three touchdowns, hit Taylor from thirteen out with 3:24 left, and converted the two-point try to make it 28-25. That’s 30.48 for Evan, who had a quarterback going off in both of the games I’ve described so far.',
      },
      {
        type: 'paragraph',
        text: 'On the other sideline, Malik Willis put up 30.02 for Jay in Miami’s first win of the year. Two quarterbacks, thirty points each, one game, and both of the managers holding them won comfortably.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the part I can’t let go of. Geno Smith threw for 287 yards and three scores, and Garrett Wilson — Keshia’s starting receiver — finished with 3.6 against a 12.3 projection. During the game the two of them were seen having a heated exchange on the sideline, which both men downplayed afterward.',
      },
      {
        type: 'paragraph',
        text: 'I don’t know what was said. I do know that somewhere in New Jersey on Sunday, two professional athletes had a public disagreement about the exact thing that cost Keshia her week, and she lost by 5.7. Nobody has ever been so well represented and so poorly served at the same time.',
      },
      { type: 'heading', text: 'BUCCANEERS 43, PANTHERS 13 — James Started This Defense' },
      {
        type: 'paragraph',
        text: 'Tampa Bay rushed for 258 yards, took five sacks off Carolina, picked them off twice and scored twenty points off turnovers. They led 33-6 at the half. Carolina’s solitary bright spot was a 50-yard touchdown to Darren Waller, and even that went wrong — the extra point was blocked and returned the other way for two.',
      },
      {
        type: 'paragraph',
        text: 'James started the Carolina defense. It scored minus three.',
      },
      {
        type: 'paragraph',
        text: 'That is the worst performance by any started player in the history of this league. Not the lowest. Negative. He submitted a lineup containing a roster spot that actively charged him for the privilege, and he did it seven days after turning in a mathematically perfect lineup and taking four awards off it.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'The organized paragraph, as required. Both ends of this board are historical: the top row is the highest score anybody has ever posted here and the bottom row is the lowest winning score anybody has ever posted here, and they happened on the same afternoon.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Burrow My Burden', topScore: 198.7, bottom: 'Nobody Knows', bottomScore: 127.2, note: 'highest score in league history' },
          { top: 'Dad Bod', topScore: 159.9, bottom: 'Tyler’s Talented Team', bottomScore: 123.4 },
          { top: 'PKM Playmakers', topScore: 138.6, bottom: 'Mr. Anderson', bottomScore: 99.4 },
          { top: 'Nix Pix a Puka Six', topScore: 124.2, bottom: 'Soft Tissue Issues', bottomScore: 93.9 },
          { top: 'Da Reigning Champ', topScore: 112.6, bottom: 'Bree’s Badass Boys', bottomScore: 105.8 },
          { top: 'Substation Superstars', topScore: 107.9, bottom: 'All Bark, All Bite', bottomScore: 102.3, note: 'lowest winning score ever recorded' },
        ],
      },
      { type: 'heading', text: 'Evan Had Six Men Over Twenty And Still Has A Losing Record' },
      {
        type: 'paragraph',
        text: 'Burrow 36.88. Tony Pollard 35.0 against a 12.94 projection, which is the largest overshoot of the week and Fantasy Nostradamus. Geno Smith 30.48. Jaxon Smith-Njigba 26.8. Quinshon Judkins 22.9. Luther Burden III 21.7.',
      },
      {
        type: 'paragraph',
        text: 'Six players over twenty points, seven starters beating their projection, and three of the six position crowns. He took The Prime Specimen, Fantasy Nostradamus and Slay Girl Slay, and he buried Doug by 71.5.',
      },
      {
        type: 'paragraph',
        text: 'And he’s 3-4. Eighth. The man who owns the single highest score in the history of this experiment has a losing record and sits outside the playoff line, which in six weeks of writing this column is the most elegant thing the schedule has ever done to anybody.',
      },
      {
        type: 'paragraph',
        text: 'Spare a thought for Doug, who scored 127.2 — a respectable total in most weeks of most seasons — and lost by 71.5 for it. He took The Bad Beat and The Public Execution out of the same game, which is a bleak sort of doubling up. He’s 1-6. I’ve run out of ways to describe this and I’m not sure he wants me to find more.',
      },
      { type: 'heading', text: 'James Went From A Perfect Lineup To The Dumpster Fire In Seven Days' },
      {
        type: 'paragraph',
        text: 'Last week I wrote the sentence “James took four awards and did not leave a single point behind.” This week he scored 93.9, the lowest total in the league, and took The Dumpster Fire. He also made eleven roster moves and lost by 30.3, which is The Galaxy Brain.',
      },
      {
        type: 'paragraph',
        text: 'Some of it wasn’t his fault. Jacksonville was on bye, so Trevor Lawrence — 36.34 for him in week 6 — sat there at zero and James had to go to Cam Ward, who gave him 6.74, and Patrick Mahomes, who gave him 7.0 against a 18.95 projection.',
      },
      {
        type: 'paragraph',
        text: 'The defense was his fault. Eleven moves in a week is a man refreshing a page, and one of those moves put a Carolina defense into his starting lineup against a team that would hang 43 on them. You can’t legislate for Mahomes. You can absolutely legislate for that.',
      },
      { type: 'heading', text: 'Jay Is Back On Top And I Called It A Week Early' },
      {
        type: 'paragraph',
        text: 'Two weeks ago I objected to Jay being in first. He then had the worst week of anybody’s season and fell to fourth, and I predicted he’d be back in the top two by the end of week 8.',
      },
      {
        type: 'paragraph',
        text: 'He’s first, with a week in hand. He beat Tyler 159.9 to 123.4 on the back of 30.02 from Malik Willis and 23.8 from Tee Higgins, and he’s 5-2 with the second-most points in the league. I’d like this noted in the same ledger as everything else, where it will be heavily outnumbered.',
      },
      {
        type: 'paragraph',
        text: 'Tyler, meanwhile, fell four places from first to fifth and collected Free Fallin’ for it. He’s now scored 1,026.3 points this season. He’s the only team in this league over a thousand, he’s ninety points clear of second, and he’s 4-3 and fifth. That prediction of mine about him finishing with the most points and not finishing first is aging like a fine wine in a cellar nobody can find.',
      },
      { type: 'heading', text: 'Justin Won The Ugliest Game Ever Played Here And I Mean That As A Compliment' },
      {
        type: 'paragraph',
        text: 'Justin beat Keshia 107.9 to 102.3. That 107.9 is the lowest winning score in the history of this league, taking the record off Jay, who set it in week 5, who took it off somebody else in week 1. The bar is in a basement and we keep finding stairs.',
      },
      {
        type: 'paragraph',
        text: 'He took four awards for it: The Cat Burglar for the lowest winning score, The Photo Finish for the closest game, The Control Group for finishing 3.5 off his projection, and The Bench Bum for the 19.8 he left behind getting there. That’s the full emotional range of a single football afternoon.',
      },
      {
        type: 'paragraph',
        text: 'Elsewhere, Chenell trailed by 44.0 during Sunday night football and won by 6.8, which is Sweatin’ It Out, and she started the best lineup her roster allowed getting there, which is The Mastermind. Dak Prescott was 26 percent of her, so that’s The One Man Army too.',
      },
      {
        type: 'paragraph',
        text: 'She did all of that on the night her entire Baltimore operation was being dismantled in front of her. Three awards out of a week that should have broken her, which is roughly the fourth time this season I’ve had to write some version of that sentence about Chenell.',
      },
      {
        type: 'paragraph',
        text: 'Mike put 138.6 on Jesse. Colin beat James. Both are 5-2, four teams sit on that record, and the gap between first and seventh in this league is currently one game.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'It’s a long one. Seven calls came due and I went three for seven, which for a man who files these in writing isn’t a great look.',
      },
      {
        type: 'paragraph',
        text: 'Keshia’s 191.3 standing as the season high: wrong, by 7.4, in twelve days. Jay back in the top two by week 8: correct, a week early. Colin starting Tyler Shough again in week 7: correct, 16.82, and I said at the time I’d have nothing further to say about it, which remains the plan.',
      },
      {
        type: 'paragraph',
        text: 'Then Monday night, where I went one for four. I said Bree holds against Chenell and that Dak Prescott and Javonte Williams wouldn’t find the 44.0 she needed. They found 50.78. I said Saquon Barkley would clear 19.8 and steal it for Keshia; he played, managed 14.1, and Keshia lost by 5.7. I said Jay holds and Tyler finishes 4-3 with the most points in the league, which is the one I got.',
      },
      {
        type: 'paragraph',
        text: 'And then there’s the other one, which is becoming a genre. I predicted the Cowboys defense would outscore Tanner McKee on Monday night. The Cowboys defense scored 4.0. McKee scored 13.54.',
      },
      {
        type: 'paragraph',
        text: 'That’s now two weeks running that I’ve picked a defense to outscore a quarterback and been beaten by double digits. Last week it was the 49ers against Jayden Daniels. I have no explanation, no defense of my own, and apparently no ability to stop.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Three calls for week 8. The byes are Houston, New Orleans, the Giants and San Francisco, so nobody is getting a prediction about a man who isn’t playing, and I’m specifically not saying anything about Colin’s quarterback, who’s one of them.',
      },
      {
        type: 'paragraph',
        text: 'Evan makes the playoffs from 3-4. He owns the highest score in league history, the most explosive roster anybody has assembled this year, and a record that says none of it has worked. One of those three things is about to stop being true.',
      },
      {
        type: 'paragraph',
        text: 'Mike finishes top four with the fewest points of any team in it. He’s 5-2 on 777.5 points, which is two hundred and forty-nine fewer than Tyler, who’s 4-3. Mike is winning this league by being in the right rooms rather than the loudest ones, and I’ve decided to respect it.',
      },
      {
        type: 'paragraph',
        text: 'And Doug finishes last in this league and does not finish last in points scored. He’s 1-6 with the ninth-most points, which means three teams are scoring less than him and beating him anyway. That is not variance any more, that is a haunting.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. Evan, enjoy the record. Everybody else, enjoy the fact that it bought him nothing.',
      },
    ],
  },
  {
    slug: 'week-7-tonight-splits-the-waiting-room',
    series: 'miracles',
    week: 7,
    title: 'Tonight Splits The Waiting Room In Half',
    summary:
      'Seven of you are 4-2, and three of this week’s games are 4-2 against 4-2, so three of you are 4-3 by Tuesday whatever happens in Philadelphia. Chenell needs Dak Prescott and Javonte Williams to find 44.0. Tyler needs the Cowboys defense to outscore CeeDee Lamb and Dallas Goedert by 11.3. Keshia needs Saquon Barkley, questionable, to find 19.8.',
    publishedAt: '2026-10-26',
    published: true,
    author: BURNER,
    coverImage: '/recaps/week-7-miracles.jpg',
    coverAlt: 'A lone football player in silhouette kneels in floodlit haze beside an empty bench, his helmet on the turf, waiting.',
    predictions: [
      {
        id: 'bree-holds-chenell',
        claim: 'Bree holds. Dak Prescott and Javonte Williams do not find the 44.0 Chenell needs, and Chenell is 4-3.',
        verdict: 'wrong',
        resolvedWeek: 7,
        resolution:
          'Prescott and Williams combined for 50.78 against the 44.0 she needed. '
          + 'Chenell won by 6.8 and is 5-2.',
      },
      {
        id: 'jay-holds-tyler',
        claim: 'Jay holds. The Cowboys D/ST does not outscore CeeDee Lamb and Dallas Goedert by 11.3, and Tyler is 4-3 with the most points in the league.',
        verdict: 'correct',
        resolvedWeek: 7,
        resolution:
          'The Cowboys defense managed 4.0 against 29.2 from Lamb and Goedert. '
          + 'Jay held and Tyler is 4-3 on 1,026.3 points, the only team over a '
          + 'thousand.',
      },
      {
        id: 'barkley-steals-it',
        claim: 'Saquon Barkley plays, clears 19.8, and Keshia comes from behind on Justin.',
        verdict: 'wrong',
        resolvedWeek: 7,
        resolution:
          'He played and managed 14.1. Keshia lost by 5.7 to the lowest winning '
          + 'score in league history.',
      },
      {
        id: 'cowboys-dst-beats-mckee',
        claim: 'The Cowboys D/ST outscores Tanner McKee on Monday night.',
        verdict: 'wrong',
        resolvedWeek: 7,
        resolution:
          'The Cowboys defense scored 4.0 and McKee scored 13.54. That is two '
          + 'weeks running I have picked a defense over a quarterback and lost '
          + 'by double digits.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Last Monday I told you the whole table was about to be 4-2, and the table obliged, which is the most cooperative thing this league has done for me all year. Seven of you walked into week 7 at 4-2, and I called it a waiting room. Tonight a man comes out with a clipboard and starts reading names.',
      },
      {
        type: 'paragraph',
        text: 'Here’s the part I’d like to believe the schedule did on purpose. Three of this week’s matchups are 4-2 against 4-2: Jay and Tyler, Colin and James, Bree and Chenell. That means three of you are 4-3 on Tuesday morning no matter what happens in Philadelphia tonight, three of you are 5-2, and the only questions left are which three, and how much screaming is involved.',
      },
      {
        type: 'paragraph',
        text: 'The building is Lincoln Financial Field, Cowboys at Eagles, 8:15 Eastern on ABC. Both teams are 2-4, which makes this less a rivalry game than a support group with a kickoff time. Philadelphia has lost four straight and starts Tanner McKee for the second week running, because Jalen Hurts is on injured reserve with blood clots. I have a lab coat and a microphone. Neither one of those is a medical degree, so that is where I stop.',
      },
      {
        type: 'paragraph',
        text: 'In his first start McKee went 26 of 45 for 215 yards and a touchdown, got sacked three times, and lost 25-14 to Carolina. He does it tonight without DeVonta Smith or Dontayvion Wicks, both ruled out. Saquon Barkley is questionable with a hamstring after missing two games, and the word on him comes about ninety minutes before kickoff. Seven of you have somebody in this game, and four of those matchups are still breathing.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'One paragraph of organization, as required by a contract I’ve never read. Two rows are finished in every sense but the clerical, and the other four come down to one game.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Burrow My Burden', topScore: 198.7, bottom: 'Nobody Knows', bottomScore: 113.2, note: 'Evan has nobody. Doug has a kicker.' },
          { top: 'Dad Bod', topScore: 130.7, bottom: 'Tyler’s Talented Team', bottomScore: 119.4, note: 'Lamb and Goedert vs the Cowboys D/ST' },
          { top: 'PKM Playmakers', topScore: 125.0, bottom: 'Mr. Anderson', bottomScore: 85.7, note: 'Tanner McKee vs George Pickens' },
          { top: 'Nix Pix a Puka Six', topScore: 124.2, bottom: 'Soft Tissue Issues', bottomScore: 93.9, note: 'nobody left on either side' },
          { top: 'Substation Superstars', topScore: 107.9, bottom: 'All Bark, All Bite', bottomScore: 88.2, note: 'Justin has nobody. Keshia has Barkley.' },
          { top: 'Bree’s Badass Boys', topScore: 105.8, bottom: 'Da Reigning Champ', bottomScore: 61.8, note: 'Bree has nobody. Chenell has Dak and Javonte.' },
        ],
      },
      { type: 'heading', text: 'THE MIRACLE: Chenell Needs Dak Prescott And Javonte Williams To Find 44.0' },
      {
        type: 'paragraph',
        text: 'Bree’s Badass Boys 105.8, Da Reigning Champ 61.8. Bree’s roster is done for the week. Chenell has two men left, Dak Prescott projected 20.7 and Javonte Williams at 15.6, which comes to 36.3 against a deficit of 44.0. So the defending champion needs her quarterback and her running back to beat their combined projection by 7.7, against a defense whose team has lost four in a row and is presumably sick of hearing about it.',
      },
      {
        type: 'paragraph',
        text: 'I want to talk about Chenell’s temperament, because I’ve been studying it since September. In week 1 she was down 46.7 and didn’t break a sweat. In week 5 she replaced her quarterback on a Wednesday with the man standing directly behind him and never explained herself to anybody. She is the only person in this league who treats a 44-point hole the way the rest of us treat a slow checkout line, and I’ve never once seen evidence that she’s wrong to.',
      },
      {
        type: 'paragraph',
        text: 'Every Dak touchdown to CeeDee Lamb pays Chenell and Jay and costs Tyler. Every one to George Pickens pays Chenell and Jesse at the same time, which is the closest those two will ever come to a joint venture. Dak Prescott is the most-rooted-for and most-rooted-against man in this league tonight, frequently on the same snap.',
      },
      { type: 'heading', text: 'THE ONE THAT DOESN’T MAKE SENSE: Tyler Needs A Defense To Outscore Two Receivers By 11.3' },
      {
        type: 'paragraph',
        text: 'Dad Bod 130.7, Tyler’s Talented Team 119.4. Jay has CeeDee Lamb at 15.1 and Dallas Goedert at 8.8. Tyler has the Cowboys D/ST at 8.5, and ESPN has Jay holding by 26.6. For Tyler to come back, his defense has to outscore Jay’s two pass catchers by 11.3, which in plain English means Dallas has to smother Tanner McKee while Dallas’s own best receiver vanishes.',
      },
      {
        type: 'paragraph',
        text: 'Tyler has scored 902.9 points this season, more than anybody in this league by a distance, and he’s about to spend Monday night rooting for the Cowboys’ defense and against the Cowboys’ best player. That’s not a fantasy strategy, that’s how every Cowboys fan I’ve ever met already watches football. Lamb leads the NFL in targets by at least one count, so Tyler is asking the most-thrown-to man in the sport to have a quiet evening in a game Dallas badly needs. Jay, meanwhile, needs nothing at all, and is about to get to 5-2 from the couch, which is where Jay does his best work.',
      },
      { type: 'heading', text: 'THE ONE THAT DEPENDS ON A HAMSTRING: Keshia Needs Saquon Barkley To Find 19.8' },
      {
        type: 'paragraph',
        text: 'Substation Superstars 107.9, All Bark, All Bite 88.2. Justin’s roster is finished. Keshia has Saquon Barkley, projected 13.9, and needs 19.8 from him. He was limited in practice Thursday and Friday, logged a full session Saturday, and is listed questionable, which I report flat and leave there. If he plays and gets loose against a Dallas defense, this is the one comeback on the board that only needs one man to have a good night rather than a historic one.',
      },
      {
        type: 'paragraph',
        text: 'If he doesn’t play, the decision lands about ninety minutes before kickoff, and lineups stay open until then. Keshia, whatever you’ve got on that bench, have it warmed up and standing by the door.',
      },
      {
        type: 'paragraph',
        text: 'As for Justin, he’s 1-5 and leading, which is a sentence he hasn’t been able to say in a while. He’s about to spend three hours rooting against a running back who missed two weeks, from a seat he can’t leave, with no lineup decisions left to make. For a man whose last Monday began with a ruled-out player sitting in his lineup at breakfast like a coat on a bar stool, that’s honestly a step forward.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Colin leads James 124.2 to 93.9 and neither of them has anybody left, so that’s the number they take into Tuesday. Colin is about to be 5-2. James, who swept four awards last week and was the most efficient man in the building, is about to be one of the three 4-3s, which is the full arc of a person who read last week’s report and apparently stopped there.',
      },
      {
        type: 'paragraph',
        text: 'Mike leads Jesse 125.0 to 85.7. Jesse needs George Pickens to outscore Mike’s quarterback, who is Tanner McKee, by 39.3. Mike doesn’t need a single point from McKee tonight and has him anyway, which is the most Mike thing in this entire post: a man holding a lottery ticket after the drawing, just to feel something.',
      },
      {
        type: 'paragraph',
        text: 'And Evan leads Doug 198.7 to 113.2, with nobody left. Doug has Brandon Aubrey, projected 7.8, and needs 85.5. Aubrey is an excellent kicker. 85.5 isn’t a kicking total, it’s a ransom note.',
      },
      {
        type: 'paragraph',
        text: 'Evan is a man who has spent half his Mondays this season on the observation deck with nobody left, holding a lead and watching somebody else’s player try to take it from him. Tonight he’s up there again, except his number is 198.7, the highest score anybody in this league has posted this season, and the coffee finally tastes fine. He’s about to be 3-4. The Observation Deck Regular has, at long last, bought a season pass.',
      },
      {
        type: 'paragraph',
        text: 'Which also means I owe Keshia an apology. I said her 191.3 from week 5 would stand as the season high. Evan has nobody left, so that number isn’t moving, and I’ll take the loss formally tomorrow, out loud, where everybody can watch.',
      },
      { type: 'heading', text: 'WHAT I THINK HAPPENS' },
      {
        type: 'paragraph',
        text: 'On the record, to be read back to me in about thirty hours by people who will enjoy it far too much.',
      },
      {
        type: 'paragraph',
        text: 'Bree holds. Dak and Javonte have a perfectly decent night and come up short of 44.0, and the reigning champion is 4-3 and completely unbothered about it, which will be the most frightening thing in the standings.',
      },
      {
        type: 'paragraph',
        text: 'Jay holds too. Lamb gets his, the Dallas defense doesn’t get enough, and Tyler finishes the night 4-3 with the most points in the league, which is fast becoming his whole personality and is also an open prediction of mine I’m quietly enjoying.',
      },
      {
        type: 'paragraph',
        text: 'And the loud ones, plural, because I learn nothing. Barkley plays, finds 19.8, and Keshia comes from behind on Justin. And the Cowboys defense outscores Tanner McKee. Yes, I called a defense over a quarterback last Monday and Jayden Daniels put 25 on it. I don’t care. A backup quarterback with no receivers against a team that needs this game is the same bet with better odds, and a man who stops making the bet after one bad night was never a scientist.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Chenell, root for Dak. Tyler, root for the Dallas defense and against Dallas’s best player, which should come naturally. Keshia, refresh the injury report at 6:45 like it owes you money. The lab reopens Tuesday with the answers.',
      },
    ],
  },
  {
    slug: 'week-6-objection-sustained',
    week: 6,
    title: 'I Filed An Objection About Jay And Somebody Processed It',
    summary:
      'Last week Jay was alone in first place with the worst winning score ever recorded. This week he posted the worst score in the league, lost by 53.9, and fell to fourth. James swept four awards and got 36.3 from the quarterback who once took a knee rather than win him a game. And Colin ignored me completely, started Tyler Shough again, and was paid 33.0 for it.',
    publishedAt: '2026-10-20',
    published: true,
    coverImage: '/recaps/week-6.jpg',
    coverAlt:
      'A football player silhouetted on hands and knees on the turf under stadium floodlights, head down, light flaring behind him.',
    author: BURNER,
    predictions: [
      {
        id: 'jay-back-in-two',
        claim: 'Jay is back in the top two by the end of week 8.',
        verdict: 'correct',
        resolvedWeek: 7,
        resolution:
          'He is first, with a week to spare, after beating Tyler 159.9 to 123.4.',
      },
      {
        id: 'colin-keeps-shough',
        claim: 'Colin starts Tyler Shough again in week 7, and I have nothing further to say on the matter.',
        verdict: 'correct',
        resolvedWeek: 7,
        resolution: 'He did. Shough went for 16.82 and Colin won by 30.3.',
      },
      {
        id: 'evan-moves-most',
        claim: 'Evan finishes the season having made more roster moves than anybody in this league, and finishes below .500 anyway.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Wrong in both halves. James made the most moves — 47 acquisitions to Evan’s 43 — and Evan finished 7-6, which is above .500 and in the playoffs.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Last Tuesday I stood here and filed a formal objection to Jay being in first place, on the grounds that he’d got there with the worst winning score in the history of this league, by the narrowest margin in the history of this league, while sitting on 35.4 points he never used.',
      },
      {
        type: 'paragraph',
        text: 'I’d like to thank whoever processed that paperwork, because the response was extremely thorough.',
      },
      {
        type: 'paragraph',
        text: 'Jay scored 90.9 on Sunday. That’s the lowest total anybody in this league posted, which is The Dumpster Fire. He lost by 53.9, which is the largest beating of the week and The Public Execution. He fell three places, which is Free Fallin’. Four awards, none of them the good kind.',
      },
      {
        type: 'paragraph',
        text: 'He also took The Socialist, for having only 19.2 points between his best starter and his worst — total equality, achieved by having nobody turn up at all. The man was in first place seven days ago. I don’t want to say I caused this, but I would like it on the record that I asked.',
      },
      { type: 'heading', text: 'TEXANS 34, JAGUARS 31 — Two Of You Had Quarterbacks In London And Both Of You Won' },
      {
        type: 'paragraph',
        text: 'At Wembley, of all places, Trevor Lawrence and C.J. Stroud spent three hours one-upping each other in front of a crowd that mostly wanted to see somebody get hit. Stroud threw for 312 yards and three touchdowns. Lawrence answered all afternoon and finished on 36.34, the best quarterback score in this league this week.',
      },
      {
        type: 'paragraph',
        text: 'James had Lawrence. Bree had Stroud for 29.98. Neither of them had to care who actually won the football game, which is the single greatest luxury this hobby offers.',
      },
      {
        type: 'paragraph',
        text: 'It got better. Travis Hunter picked Stroud off in the end zone, and Cam Little — James’s kicker, the man he signed in week 5 after the Fitzgerald incident — came on and hit a 60-yard field goal to tie it. Ka’imi Fairbairn won it back from 49 as time expired, which cost Jacksonville the game and cost James nothing whatsoever.',
      },
      {
        type: 'paragraph',
        text: 'Now. I need to talk about Trevor Lawrence for a moment, because there’s unfinished business.',
      },
      {
        type: 'paragraph',
        text: 'In week 3 that man reached the one-yard line with his team up 28-6, took a knee rather than score, and handed the touchdown to Bhayshul Tuten on the next play — a running back in Tyler’s flex. James won that week by 4.8. The margin was smaller than the points his own quarterback politely declined to take.',
      },
      {
        type: 'paragraph',
        text: 'This week Lawrence put 36.34 on the board and James won by 53.9. I’m not saying the ledger is settled. I’m saying it’s been noted, in pen, and that Lawrence may consider the matter closed from my end.',
      },
      { type: 'heading', text: 'BILLS 33, RAIDERS 30 — James Picked A Man Up On Tuesday And Was Paid On Sunday' },
      {
        type: 'paragraph',
        text: 'Buffalo led this thing 23-13 going into the fourth and then had to survive a 17-point Raiders quarter to leave with it. Tre Tucker caught a 44-yard touchdown from Kirk Cousins with 1:32 on the clock to bring Las Vegas within three, and that catch is the reason this section exists.',
      },
      {
        type: 'paragraph',
        text: 'Tucker was a free agent on Tuesday. James picked him up, started him, and watched him clear an 8.6 projection by 15.6 on the way to 24.2 points and the receiver crown. That’s The Waiver Wire Wizard and Fantasy Nostradamus in one transaction.',
      },
      {
        type: 'paragraph',
        text: 'Kirk Cousins threw that touchdown for 23.52 of Bree’s points, so she was quietly collecting from both ends of the same play, which is becoming a habit with her. Josh Allen went for 255 yards and two scores and gave Jesse 22.3 against a 29.2 projection — a perfectly respectable afternoon that we will return to, because Jesse lost by 5.1 and I want to build to it properly.',
      },
      { type: 'heading', text: 'SAINTS 34, GIANTS 27 — The Part Where I Eat My Own Homework' },
      {
        type: 'paragraph',
        text: 'New Orleans snapped a three-game losing streak at MetLife, built a 24-point lead, and then held on while the Giants came back at them. Tyler Shough went 16 of 30 for 144 yards and three touchdown passes, then ran one in himself on a sneak. Four scores. Thirty-two point nine six fantasy points.',
      },
      {
        type: 'paragraph',
        text: 'Last Tuesday I predicted that Colin would start a different quarterback this week. I checked the bye schedule, I was very pleased with myself about checking the bye schedule, and I wrote it down as a finding.',
      },
      {
        type: 'paragraph',
        text: 'Colin started Tyler Shough.',
      },
      {
        type: 'paragraph',
        text: 'I described that loyalty last week as “a version that’s simply not having looked recently.” It paid 33.0 and won him the week by 33.0, which is a coincidence I find personally offensive. Isaiah Likely took 20.9 and the tight end crown out of the losing side for Chenell, who has now had the best tight end in this league in three separate weeks and has never once mentioned it.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'One organized paragraph a week, as agreed. Note that five of these six were decided by more than sixteen points, which after last week’s festival of half-point margins feels like the league overcorrecting on purpose.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Soft Tissue Issues', topScore: 144.7, bottom: 'Dad Bod', bottomScore: 90.9, note: 'largest margin of the week' },
          { top: 'Bree’s Badass Boys', topScore: 137.3, bottom: 'Nobody Knows', bottomScore: 120.4 },
          { top: 'Nix Pix a Puka Six', topScore: 135.5, bottom: 'Substation Superstars', bottomScore: 102.5 },
          { top: 'Tyler’s Talented Team', topScore: 132.3, bottom: 'Mr. Anderson', bottomScore: 127.2 },
          { top: 'Da Reigning Champ', topScore: 117.1, bottom: 'All Bark, All Bite', bottomScore: 112.6, note: 'closest game of the week' },
          { top: 'PKM Playmakers', topScore: 113.5, bottom: 'Burrow My Burden', bottomScore: 91.5 },
        ],
      },
      { type: 'heading', text: 'James Took Four Awards And Did Not Leave A Single Point Behind' },
      {
        type: 'paragraph',
        text: 'The Mastermind, The Prime Specimen, Fantasy Nostradamus and The Waiver Wire Wizard. One manager, one Sunday, four trophies off the same roster.',
      },
      {
        type: 'paragraph',
        text: 'The Mastermind is the one that should worry the rest of you. It means that out of everything on his roster, there was no better lineup available — not one point sitting anywhere it shouldn’t have been. Lawrence 36.34, McCaffrey 26.2, Tucker 24.2, and a kicker who hit from sixty.',
      },
      {
        type: 'paragraph',
        text: 'It wasn’t even a clean week for him. Patrick Mahomes gave him 11.48 against a 23.3 projection and Brock Bowers managed 9.0 on a 16.19. He won by 53.9 anyway, with two of his better players actively working against him, which tells you roughly everything about the afternoon Jay was having.',
      },
      { type: 'heading', text: 'Seven Of You Are 4-2 And I Have Stopped Making Predictions About It' },
      {
        type: 'paragraph',
        text: 'Tyler, Chenell, Bree, Jay, Colin, Mike and James. Seven teams, one record, separated by nothing but points scored. In week 3 I predicted the logjam would be gone by week 5. It has instead recruited.',
      },
      {
        type: 'paragraph',
        text: 'Tyler’s on top of it with 902.9 points for the season, which is ninety-two more than anybody else and still only worth 4-2. Mike is sixth in the same group on 638.9, which is two hundred and sixty-four points fewer. Those two men have the identical record. I want somebody to explain that to me slowly.',
      },
      {
        type: 'paragraph',
        text: 'Below them it’s thinning out fast. Evan, Keshia and Jesse are 2-4. Doug and Justin are 1-5, and Doug has now scored 748.2 points — more than Mike, who is 4-2 and sixth — on his way to one win. I keep writing variations of this sentence about Doug and it keeps being true.',
      },
      { type: 'heading', text: 'The Rest Of The Carnage' },
      {
        type: 'paragraph',
        text: 'Mike won the week’s quietest game and took four awards for it: The Cat Burglar for the lowest winning score, Sweatin’ It Out for a 36.5-point hole he climbed out of during the early games, The One Man Army because Drake Maye was 26 percent of him, and The Understudy for leaving Daniel Jones on the bench for 17.76.',
      },
      {
        type: 'paragraph',
        text: 'Two weeks ago I called Maye’s 47.46 the best performance in league history. He followed it with 29.8 and that now reads as a quiet week. Mike is 4-2. The week 2 prediction that he wouldn’t finish last is aging like something expensive.',
      },
      {
        type: 'paragraph',
        text: 'Chenell beat Keshia by 4.5 in the closest game of the week, which is The Photo Finish, and she did it while Derrick Henry gave her 4.5 against a 17.64 projection. Her margin of victory and her running back’s entire afternoon were the same number. I have checked this twice.',
      },
      {
        type: 'paragraph',
        text: 'Jesse scored 127.2 and lost by 5.1 to Tyler, which is The Bad Beat and the third week running that something structurally unfair has happened to that roster. In week 1 I called it the most dangerous in the league. It’s 2-4 and tenth, and I’m carrying that prediction around like a receipt for something I no longer own.',
      },
      {
        type: 'paragraph',
        text: 'Evan made 19 roster moves and lost by 22.0, which is The Galaxy Brain and a genuinely impressive ratio of effort to outcome. Bree took The Bench Bum with 23.2 unused and The Control Group by finishing 0.9 off her projection, and she still won by 16.9, because beating Doug this season requires almost nothing of anybody.',
      },
      {
        type: 'paragraph',
        text: 'Keshia lost by 4.5 and is 2-4 while sitting on the fourth-most points in this league, which is the Doug condition caught at an earlier stage. Justin lost by 33.0 and is 1-5, and Brock Purdy handed him 19.36 against a 26.64 projection on a night he needed a great deal more than that.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'One item this week and it’s a big one. I said Colin starts a different quarterback in week 6. He did not. Shough went for 32.96 and won him the game by a margin identical to his own score, and I’d like to be clear that I’m not annoyed about being wrong, I’m annoyed about the arithmetic showing off.',
      },
      {
        type: 'paragraph',
        text: 'The Monday board treated me better. I said Bree holds and Doug goes to 1-5, which needed Jayden Daniels not to outscore George Kittle and Eddy Pineiro by 22.5. Daniels managed 25.0, the two of them combined for 19.4, and the gap came in at 5.6.',
      },
      {
        type: 'paragraph',
        text: 'I also said Colin holds and Justin joins Doug in the basement, which needed Brock Purdy not to beat Mike Evans by 41.5. Purdy went 19.36 against Evans’s 10.9. Both held, and the basement has bunk beds exactly as advertised.',
      },
      {
        type: 'paragraph',
        text: 'Then I got greedy. I predicted the 49ers defense would outscore Jayden Daniels on Monday night, described it in writing as “the loud one,” and invited all of you to read it back to me in thirty hours. The 49ers defense scored 7.0. Daniels scored 25.0.',
      },
      {
        type: 'paragraph',
        text: 'Everything else is still open. Jesse’s roster is aging badly. Mike not finishing last is aging extremely well. Doug hasn’t made another forty-move week yet, and Evan hasn’t had his second bad beat, though he’s had every other kind of week available.',
      },
      {
        type: 'paragraph',
        text: 'And Keshia’s 191.3 from week 5 is still standing as the season high. The closest anybody came on Sunday was James at 144.7, which is forty-six points short. That one’s looking better by the week, so naturally I expect to lose it around Thanksgiving.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'Here’s what we learned. Trevor Lawrence settles his debts eventually. Colin doesn’t read this column, or reads it and does the opposite, and either way he’s 4-2. And an objection filed in this laboratory on a Tuesday can apparently reach the top of the table by the following Sunday.',
      },
      {
        type: 'paragraph',
        text: 'Three calls for week 7, and the byes are Buffalo, Jacksonville, the Chargers and Washington, so nobody is getting a prediction about a man who isn’t playing. We’ve been through that.',
      },
      {
        type: 'paragraph',
        text: 'Jay is back in the top two by the end of week 8. He’s 4-2 with the fourth-most points in the league and he just had the worst week of anybody’s season — that’s a floor, not a trend, and I’ve used that line before about somebody who then went and made me look clever.',
      },
      {
        type: 'paragraph',
        text: 'Colin starts Tyler Shough again in week 7. New Orleans is playing. I have nothing further to say on the matter and I’d appreciate it if nobody brought it up.',
      },
      {
        type: 'paragraph',
        text: 'And Evan finishes this season having made more roster moves than anybody in this league, and finishes below .500 anyway. Nineteen in one week is not a strategy, it’s a nervous habit with a waiver wire attached.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. Somebody go and check on Jay.',
      },
    ],
  },
  {
    slug: 'week-6-the-whole-table-is-about-to-be-4-2',
    series: 'miracles',
    week: 6,
    title: 'The Whole Table Is About To Be 4-2',
    summary:
      'Jay is the only 4-1 team in the league, trails James by 27.7 and has nobody left. Five of you are headed for 4-2 whatever happens in Santa Clara, and seven if Bree and Colin hold. Doug needs Jayden Daniels to outscore George Kittle and a kicker by 22.5. Justin needs Brock Purdy to outscore his own best receiver by 41.5.',
    publishedAt: '2026-10-19',
    published: true,
    author: BURNER,
    predictions: [
      {
        id: 'bree-holds-doug-1-5',
        claim: 'Bree holds. Jayden Daniels does not outscore Kittle and Pineiro by 22.5, and Doug is 1-5.',
        verdict: 'correct',
        resolvedWeek: 6,
        resolution:
          'Daniels went for 25.0, Kittle and Pineiro combined for 19.4, and the '
          + 'gap was 5.6 against the 22.5 Doug needed. Bree held and Doug is 1-5.',
      },
      {
        id: 'colin-holds-justin-1-5',
        claim: 'Colin holds. Purdy does not outscore Mike Evans by 41.5, and Justin is 1-5 alongside Doug.',
        verdict: 'correct',
        resolvedWeek: 6,
        resolution:
          'Purdy managed 19.36 against Mike Evans’s 10.9 — a gap of 8.5 against '
          + 'the 41.5 Justin needed. Colin held and Justin is 1-5.',
      },
      {
        id: 'niners-dst-beats-daniels',
        claim: 'The 49ers D/ST outscores Jayden Daniels on Monday night.',
        verdict: 'wrong',
        resolvedWeek: 6,
        resolution:
          'The 49ers defense scored 7.0. Jayden Daniels scored 25.0. I called '
          + 'this one “the loud one” and asked to have it read back to me, which '
          + 'is exactly what happened.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Last Monday I told you one running back was holding up the entire table, and Kyren Williams held it by half a point, and Jay walked into this week as the only 4-1 team in the league. I want you to keep that picture in your head for a moment, because this morning the table is on the floor.',
      },
      {
        type: 'paragraph',
        text: 'Jay has 90.9 points and nobody left to add to them. James has 118.5 and Christian McCaffrey still to come. The man at the top of this league trails by 27.7 and spends tonight on the observation deck with a pencil, checking arithmetic that has stopped taking questions.',
      },
      {
        type: 'paragraph',
        text: 'So here is the state of the experiment. Five of you are headed for 4-2 no matter what happens in Santa Clara tonight, and if Bree and Colin hold their leads, it’s seven. Seven people at 4-2 isn’t a standings table. It’s a waiting room, and somebody has taken all the magazines.',
      },
      {
        type: 'paragraph',
        text: 'Commanders at 49ers, 8:15 Eastern on ESPN and ABC, Levi’s Stadium. San Francisco is 5-0 and favored by seven and a half. Washington is 1-3-1, coming off an overtime loss to the Giants in which it had a field goal available and nobody on the sideline apparently in charge of the clock. The total is 52.5, six of you have somebody in it, and only two of those games can still change hands.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'I’m required to be organized for exactly one paragraph and I resent it the way a cat resents a bath. Two rows on this board have nobody left on either side, and two more have nobody left on one.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Bree’s Badass Boys', topScore: 117.9, bottom: 'Nobody Knows', bottomScore: 95.4, note: 'Kittle and Pineiro vs Jayden Daniels' },
          { top: 'Nix Pix a Puka Six', topScore: 124.6, bottom: 'Substation Superstars', bottomScore: 83.1, note: 'Mike Evans vs Brock Purdy' },
          { top: 'Soft Tissue Issues', topScore: 118.5, bottom: 'Dad Bod', bottomScore: 90.9, note: 'Jay has nobody. James has McCaffrey.' },
          { top: 'PKM Playmakers', topScore: 106.5, bottom: 'Burrow My Burden', bottomScore: 91.5, note: 'Evan has nobody. Mike has the 49ers D/ST.' },
          { top: 'Tyler’s Talented Team', topScore: 132.3, bottom: 'Mr. Anderson', bottomScore: 127.2, note: 'nobody left on either side' },
          { top: 'Da Reigning Champ', topScore: 117.1, bottom: 'All Bark, All Bite', bottomScore: 112.6, note: 'nobody left on either side' },
        ],
      },
      { type: 'heading', text: 'THE MIRACLE: Doug Needs Jayden Daniels To Outscore George Kittle And A Kicker By 22.5' },
      {
        type: 'paragraph',
        text: 'Bree’s Badass Boys 117.9, Nobody Knows 95.4. Doug has one man left, Jayden Daniels, projected 22.7. Bree has two, George Kittle at 12.4 and Eddy Pineiro at 8.7, and ESPN has her holding by 20.9. Put plainly, Doug needs his quarterback to outscore Bree’s tight end and kicker combined by 22.5, and if those two simply hit their numbers, that means Daniels needs something north of 43.',
      },
      {
        type: 'paragraph',
        text: 'Daniels came back last week after missing two games with a dislocated elbow. My doctorate is in Applied Gridiron Sciences, which the licensing board has been extremely clear is not the same thing. In that return he went 17 of 25 for 199 yards and ran in two touchdowns, which was a good afternoon. Doug needs roughly two of those afternoons, stacked, inside one evening, against a defense that allows the third-fewest points in the league.',
      },
      {
        type: 'paragraph',
        text: 'Here’s what I find beautiful about Doug. Last week he put up 172.8 points and lost. This week he needs a 43-point quarterback night to avoid 1-5. Doug isn’t a fantasy manager, he’s a man who keeps lighting the Bunsen burner under the wrong flask and then filing a complaint about the temperature of the room.',
      },
      {
        type: 'paragraph',
        text: 'And look at who’s rooting against him. Every 49ers drive that stalls in the red zone pays Bree three points through Pineiro. Every Daniels sack pays Mike, whose matchup is finished in every sense except the clerical, and who therefore has the 49ers defense as a pure hobby tonight. Mike has nothing to play for and is the one person in the league who can personally ruin Doug’s evening, which is the most dangerous kind of scientist there is.',
      },
      {
        type: 'paragraph',
        text: 'For what it’s worth on that front, Washington’s line is allowing pressure on more than 38 percent of dropbacks. San Francisco will be without Nick Bosa. Those two facts are about to have a long argument on national television, and Doug watches every snap.',
      },
      { type: 'heading', text: 'THE LONG SHOT: Justin Needs Brock Purdy To Outscore Mike Evans By 41.5' },
      {
        type: 'paragraph',
        text: 'Nix Pix a Puka Six 124.6, Substation Superstars 83.1. Colin has Mike Evans left, projected 12.6 and listed questionable while playing through a rib injury, which I report flat and leave there. Justin has Brock Purdy, projected 26.6, and the projections have Colin holding by 27.5.',
      },
      {
        type: 'paragraph',
        text: 'Now the geometry, because it’s cruel. Purdy leads the NFL with 13 touchdown passes, and Evans is one of his favorite targets. Every time Purdy finds Evans in the end zone, both managers get paid, and Justin nets roughly nothing. What Justin needs is a monumental night from his quarterback with the ball going to literally anybody except the receiver who plays for Colin. Kittle, ideally. That helps Bree, which helps Justin not at all, but it does spread the joy around the building.',
      },
      {
        type: 'paragraph',
        text: 'The single most optimistic preview I could find this morning has Purdy throwing for 300 yards and three touchdowns and San Francisco winning 44-7. That’s a fantastic night for a quarterback. It isn’t within shouting distance of 41.5 more than Mike Evans, and that’s the best case anybody in America is willing to put in writing.',
      },
      {
        type: 'paragraph',
        text: 'There’s also a housekeeping matter. Jacory Croskey-Merritt has been ruled out after missing practice all week, and as of this morning he is still sitting in Justin’s lineup, projected 0.0, holding the seat like a coat left on a bar stool. Lineups stay open until kickoff. If there’s anybody on that bench who plays for either of these two teams, now would be the moment, Justin.',
      },
      { type: 'heading', text: 'THE ONE NOBODY CAN FIX: Jay Is 4-1, Trails By 27.7, And Has Nobody Left' },
      {
        type: 'paragraph',
        text: 'Soft Tissue Issues 118.5, Dad Bod 90.9. Jay’s roster is finished. James has McCaffrey, projected 19.2, and doesn’t need a single one of those points. For Jay to stay alone at the top, McCaffrey would have to finish tonight at minus 27.8, which would require him to spend the evening handing the football to the Commanders on purpose.',
      },
      {
        type: 'paragraph',
        text: 'I’d like the league to appreciate the symmetry here. Jay is 4-1 because of the narrowest margin this league has ever recorded, 0.58 points. He is about to be 4-2 because of something in the region of thirty. The universe gave him half a point last Monday and is now sending the invoice with interest.',
      },
      {
        type: 'paragraph',
        text: 'As for James, two weeks ago he lost to a pair of kickers in the same football game. Last week he beat the man I had penciled in at the top of the table. This week he is about to take down the actual top of the table, while his running back shares the backfield with Kaelon Black more than he has in past seasons. James doesn’t need him tonight. He would simply like the points for his self-esteem.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Tyler leads Jesse 132.3 to 127.2 and neither of them has anybody left, so that’s the number they carry into Tuesday. Tyler walked in with more points than anyone in the league and is about to be one of as many as seven people at 4-2, which is the most Tyler outcome I can imagine. Jesse, the roster I once called the most dangerous in the league, is headed to 2-4.',
      },
      {
        type: 'paragraph',
        text: 'Chenell leads Keshia 117.1 to 112.6, both rosters empty. Four and a half points between them, the reigning champion edging toward 4-2 and Keshia headed to 2-4 with nothing left to do about it but watch.',
      },
      {
        type: 'paragraph',
        text: 'Mike leads Evan 106.5 to 91.5, and Evan has nobody left. Evan, welcome back to the observation deck. You had one week off. The coffee hasn’t improved and neither has the view.',
      },
      { type: 'heading', text: 'WHAT I THINK HAPPENS' },
      {
        type: 'paragraph',
        text: 'On the record, to be read back to me in about thirty hours, by people who will enjoy it.',
      },
      {
        type: 'paragraph',
        text: 'Bree holds. Daniels plays well and plays nowhere near well enough, and Doug is 1-5, which is the record of a man who scored 172.8 last week, and I will be bringing that up.',
      },
      {
        type: 'paragraph',
        text: 'Colin holds too, and Justin joins Doug at 1-5. The basement gets bunk beds, and seven of you are 4-2 on Tuesday morning, which means the tiebreaker does all the work this week and I have to read the tiebreaker, which I resent.',
      },
      {
        type: 'paragraph',
        text: 'And the loud one. The 49ers defense, owned by a man with nothing left to play for, outscores Jayden Daniels tonight. ESPN has it at 7.1 against 22.7. I don’t care. Undefeated home team, an offensive line across the field that gives up pressure on more than a third of its dropbacks, and Mike has never once in his life needed a thing to happen and gotten it, so the moment he stops needing it, it arrives.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Doug, root for your quarterback. Justin, root for yours and against his best receiver. Bree, root for field goals, which is a sentence no human being has ever wanted to hear. The lab reopens Tuesday with the answers.',
      },
    ],
  },
  {
    slug: 'week-5-twelve-records-fell',
    week: 5,
    title: 'Twelve Records Fell And Doug Set One Of Them By Losing',
    summary:
      'Drake Maye produced the best performance in the history of this league and Mike barely had to be in the room for it. Doug scored 172.8 and lost. Jay took over first place with the worst winning score ever recorded, by the narrowest margin ever recorded, while sitting on 35.4 points. And Chenell replaced her quarterback on Wednesday with the man standing directly behind him, which is the single most ruthless thing anybody has done all season.',
    publishedAt: '2026-10-13',
    published: true,
    coverImage: '/recaps/week-5.jpg',
    coverAlt:
      'A quarterback silhouetted at the top of his throwing motion under stadium floodlights, the ball still in his raised hand.',
    author: BURNER,
    predictions: [
      {
        id: 'colin-new-qb',
        claim: 'Colin starts a different quarterback in week 6. New Orleans is not on bye. I checked this time.',
        verdict: 'wrong',
        resolvedWeek: 6,
        resolution:
          'Colin started Tyler Shough again. Shough threw three touchdowns and '
          + 'ran a fourth in for 32.96, and Colin won the week by 33.0 — a margin '
          + 'identical to his quarterback’s score, which I take personally.',
      },
      {
        id: 'tyler-points-no-crown',
        claim: 'Tyler finishes the regular season with more points scored than anybody in the league and does not finish first.',
        verdict: 'correct',
        resolvedWeek: 13,
        resolution:
          'Tyler finished with 1806.48, the most points in the league by 10.12, and finished ninth. Called in week 5 and it aged like it was carved somewhere.',
      },
      {
        id: 'keshia-191-stands',
        claim: 'Keshia’s 191.3 is the highest score anybody posts this season.',
        verdict: 'wrong',
        resolvedWeek: 7,
        resolution:
          'Evan posted 198.7 in week 7, beating it by 7.4 and taking the '
          + 'all-time record. I invited the league to bring this one back to me '
          + 'in January. It took twelve days.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. I want to tell you about my record book, because I suspect it explains something about me that a professional would charge money to unpack. It lives in a drawer in this laboratory and it’s written in pen.',
      },
      {
        type: 'paragraph',
        text: 'The whole appeal of the thing is that it doesn’t change very often. A record falls once a month, maybe twice if the month’s feeling theatrical, and the rest of the time it just sits there being correct — which is all I’ve ever asked of anything.',
      },
      {
        type: 'paragraph',
        text: 'Twelve of its entries are now wrong. All twelve went wrong on the same Sunday afternoon, and I’ve spent the days since standing over an open drawer with a pen in my mouth like a man who’s come home to a burglary.',
      },
      {
        type: 'paragraph',
        text: 'One of you set an all-time league record by losing a football game. I didn’t think that was structurally possible, and I’m not going to be gentle about it, because what he did doesn’t deserve gentle. It deserves a plaque.',
      },
      { type: 'heading', text: 'PATRIOTS 45, RAIDERS 17 — Mike Now Owns The Best Thing That Has Ever Happened Here' },
      {
        type: 'paragraph',
        text: 'Drake Maye completed 26 of 34 for 374 yards and four touchdowns, then ran a fifth in from three yards out purely to be rude about it, and New England removed Las Vegas from the premises 45 to 17.',
      },
      {
        type: 'paragraph',
        text: 'The projection on him that morning was 22.69. He finished on 47.46, the highest score any started player has ever produced in this league, taking down Josh Allen’s 46.82 from week 2 — a figure I stood here and called untouchable, which is a thing I keep doing and keep not learning from.',
      },
      {
        type: 'paragraph',
        text: 'He also cleared his own projection by 24.77, which is a separate record, filed in a separate place, in the same drawer, on the same afternoon. Mike pulled The Prime Specimen, Fantasy Nostradamus and The One Man Army out of a single quarterback, and 39 percent of his entire team output arrived from a man he drafted and then, I’d wager heavily, didn’t think about again until a fortnight ago.',
      },
      {
        type: 'paragraph',
        text: 'I’d remind the room that in week 2 this same manager scored 55.4 with a full roster of professional athletes, and that I stood here and called it a floor rather than a trend. I was being generous the specific way you’re generous to a nephew. That floor now holds the best individual performance in the history of this experiment.',
      },
      { type: 'heading', text: 'STEELERS 34, COLTS 22 — Three Of You Were In This Game And Exactly One Of You Enjoyed It' },
      {
        type: 'paragraph',
        text: 'Pittsburgh beat Indianapolis 34 to 22 behind Jaylen Warren, who put up 188 total yards and scored from 80 out as a receiver in the first quarter and from 50 as a runner in the third. That’s an unusual way to spend an evening.',
      },
      {
        type: 'paragraph',
        text: 'Keshia had him in her lineup for 33.8 against a projection of 15.88, so she’s the one who enjoyed it — and she’s going to come up again later under considerably less pleasant circumstances.',
      },
      {
        type: 'paragraph',
        text: 'Aaron Rodgers threw 22 of 31 for 235 yards and three touchdowns in that same football game, and Tyler watched the entire thing from behind the blast glass, because Rodgers was on his bench. Twenty-eight points, fully visible, doing nothing whatsoever.',
      },
      {
        type: 'paragraph',
        text: 'Meanwhile Spencer Shrader matched a franchise record with five field goals, which accounts for fifteen of the twenty-two points Indianapolis managed all night. Evan’s kicker outscored most of Evan’s actual football players and collected the kicker crown on the way past.',
      },
      { type: 'heading', text: 'RAVENS 30, FALCONS 23 (OT) — Chenell Bought The Understudy On Wednesday' },
      {
        type: 'paragraph',
        text: 'Lamar Jackson didn’t play. Ankle. He watched the whole thing from the sideline in street clothes, and I stayed at a Holiday Inn Express last night but I’m still not qualified to tell you one thing more than that.',
      },
      {
        type: 'paragraph',
        text: 'What’s funny, and frankly the most instructive thing that happened in this league all week, is what Chenell did about it. Because Chenell owns Lamar Jackson.',
      },
      {
        type: 'paragraph',
        text: 'A normal, emotionally healthy person in that position absorbs the zero, says something philosophical about variance, and plays the week with a hole in the middle of the lineup. Chenell went to the waiver wire on Wednesday and bought the man standing directly behind him, with the brisk and faintly unsettling efficiency of a woman replacing a dead houseplant twenty minutes before guests arrive.',
      },
      {
        type: 'paragraph',
        text: 'Tyler Huntley went 24 of 32 for 201 yards and two touchdowns. He threw the tying score to Devontez Walker with forty seconds left in regulation, Derrick Henry — also Chenell’s, because obviously — took the direct snap for the conversion that forced overtime, and then Huntley went and walked in the winner himself.',
      },
      {
        type: 'paragraph',
        text: 'That’s 28.04 out of the superflex slot from a quarterback who was unemployed on Tuesday, and it’s the best waiver pickup in the history of this league by eight full points.',
      },
      {
        type: 'paragraph',
        text: 'Isaiah Likely added 26.9 and the tight end crown out of New York, which is another record. She started the best lineup her roster permitted with nothing left behind anywhere on it — that’s The Mastermind — and she assembled the whole thing in a week when her starting quarterback was standing on a sideline in a tracksuit.',
      },
      { type: 'heading', text: 'VIKINGS 23, SAINTS 13 — Colin Was Rewarded With Ninety-Six Yards And Two Interceptions' },
      {
        type: 'paragraph',
        text: 'Minnesota beat New Orleans 23 to 13 in a game where the Saints generated 142 yards of total offense, which isn’t really a football game so much as an incident that took place on a field.',
      },
      {
        type: 'paragraph',
        text: 'Tyler Shough completed 16 of 25 for 96 yards and threw two interceptions. The projection said 20.21. The scoreboard said 1.84. That’s the largest gap between expectation and reality any healthy starter has ever produced in this league, and it’s now in my book, in my handwriting, in pen.',
      },
      {
        type: 'paragraph',
        text: 'Colin lost by 3.2. To Chenell. The woman who’d spent her Wednesday shopping.',
      },
      {
        type: 'paragraph',
        text: 'I want to be careful here, because Colin didn’t do anything stupid — he started his quarterback, and starting your quarterback is what quarterbacks are structurally for. But there’s a version of loyalty that’s a virtue and a version that’s simply not having looked recently, and on Sunday the distance between those two was 3.2 points and one waiver claim somebody else thought to make.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'I’m contractually obliged to be organized for one paragraph a week and I resent it every single time. Less than usual today, though, because the top row of this thing is a historical document and I’d quite like it framed.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'All Bark, All Bite', topScore: 191.3, bottom: 'Nobody Knows', bottomScore: 172.8, note: 'highest-scoring game in league history' },
          { top: 'Soft Tissue Issues', topScore: 146.0, bottom: 'Tyler’s Talented Team', bottomScore: 130.5 },
          { top: 'Burrow My Burden', topScore: 134.9, bottom: 'Mr. Anderson', bottomScore: 128.9 },
          { top: 'Da Reigning Champ', topScore: 134.2, bottom: 'Nix Pix a Puka Six', bottomScore: 131.0 },
          { top: 'PKM Playmakers', topScore: 122.1, bottom: 'Bree’s Badass Boys', bottomScore: 95.1 },
          { top: 'Dad Bod', topScore: 113.2, bottom: 'Substation Superstars', bottomScore: 112.7, note: 'narrowest margin ever recorded' },
        ],
      },
      { type: 'heading', text: 'Keshia And Doug Played The Biggest Game In League History And One Of Them Had To Lose It' },
      {
        type: 'paragraph',
        text: '191.3 against 172.8. That’s three hundred and sixty-four points inside a single matchup, clearing the old combined record by eighteen and making every other row on that board look like a warm-up act performed in an empty room.',
      },
      {
        type: 'paragraph',
        text: 'Two people went out on a Sunday and staged the highest-scoring game this league has ever hosted. Because of how any of this works, one of them had to come home with a loss.',
      },
      {
        type: 'paragraph',
        text: 'It was Doug. He scored 172.8 and lost by 18.5, which makes him the highest losing score in league history and therefore the answer to a trivia question nobody’s ever wanted to be the answer to.',
      },
      {
        type: 'paragraph',
        text: 'Jayden Daniels gave him 32.26. Bucky Irving gave him 30.5 against a 13.99 projection, the sort of overperformance that wins an ordinary week outright. He did every single thing the job asks of a man, he’s 1-4, and in five weeks I’ve never been less able to explain something to a room.',
      },
      {
        type: 'paragraph',
        text: 'Keshia was trailing by 56.3 before Sunday had so much as kicked off, which is less a deficit than a diagnosis, and then won by 18.5 with seven starters beating their projections.',
      },
      {
        type: 'paragraph',
        text: 'She took Sweatin’ It Out and Slay Girl Slay, and in the same motion left Jordan Love on the bench for 29.28 and picked up The Understudy. That’s impressive multitasking when two of those are compliments and one’s an accusation.',
      },
      {
        type: 'paragraph',
        text: 'Three trophies, a league-record shootout, and a 2-3 record to show for it. I’m merely the man who has to write it down.',
      },
      { type: 'heading', text: 'Jay Is Alone In First Place And I Would Like To Formally Object' },
      {
        type: 'paragraph',
        text: 'Jay beat Justin by 0.58 points. Fifty-eight hundredths of a point. That’s the narrowest margin ever recorded in this league, which means it’s simultaneously the narrowest defeat ever recorded in this league, so Justin owns that entry permanently. It’s the sort of thing that comes up at weddings.',
      },
      {
        type: 'paragraph',
        text: 'Jay won the game with 113.24, the lowest winning score ever recorded here, and he managed it while leaving 35.4 points sitting untouched on his bench. That took The Bench Bum.',
      },
      {
        type: 'paragraph',
        text: 'So let’s total the week up for the man currently leading this league. Worst winning score in recorded history. Smallest margin in recorded history. Largest pile of unused points on the board. First place.',
      },
      {
        type: 'paragraph',
        text: 'Four and one. He had Jahmyr Gibbs for 35.2 and the running back crown, and he also started CeeDee Lamb for 1.9 against a 15.48 projection, so the afternoon wasn’t smooth for him either. He just kept winning, which I’m beginning to think is a personality trait rather than a result.',
      },
      {
        type: 'paragraph',
        text: 'On Monday morning I wrote that Kyren Williams was the only man standing between Jay and the top of this table, and that he was projected for almost exactly enough. Williams went for 16.6 against a projection of 16.07.',
      },
      {
        type: 'paragraph',
        text: 'He cleared it by half a point and Jay won by half a point. I’ve never in my professional life been so precisely correct about something so profoundly stupid, and I’d like that on the record before we arrive at the portion of the broadcast where I’m wrong four separate times.',
      },
      { type: 'heading', text: 'James Read The Last Report, Which Is More Than I Can Say For Most Of You' },
      {
        type: 'paragraph',
        text: 'Last week I pointed out, at some length and with real enthusiasm, that Jameis Winston had put up 26.0 on James’s bench while his starting quarterback managed 15.1, and that swapping those two men alone would have flipped the result. I said it to be cruel. I didn’t expect it to be actionable.',
      },
      {
        type: 'paragraph',
        text: 'This week Winston started, scored 31.74 against a 17.14 projection, and James beat Tyler 146.0 to 130.5 to climb to 3-2. Somebody in this league reads the findings and then goes and acts on them, and I intend to be completely insufferable about it for the rest of the season.',
      },
      {
        type: 'paragraph',
        text: 'Tyler’s now scored 770.6 points this year. That’s eighty-six more than anybody else in the league, and it has purchased him a 3-2 record and second place.',
      },
      {
        type: 'paragraph',
        text: 'That’s the second time in this report I’ve had to bring up his bench and we’re only in week 5. The most talented roster in this experiment continues to be driven like a rental car: quickly, carelessly, and with no visible concern for what any of it costs.',
      },
      { type: 'heading', text: 'THE INVOICE' },
      {
        type: 'paragraph',
        text: 'Which brings us to the portion of the broadcast where I pay for my own opinions. This week the bill is substantial.',
      },
      {
        type: 'paragraph',
        text: 'In week 1 I said Tyler’s 153.3 would finish the season as the highest losing score anybody posts. Doug cleared it by 19.5 on Sunday, so that one’s gone.',
      },
      {
        type: 'paragraph',
        text: 'In week 3 I said the 2-1 logjam would be gone by week 5 and that Tyler would be standing alone at the top of it. The logjam didn’t clear, it grew — six of you are 3-2 — and the man alone at the top is Jay. Wrong in both halves of one sentence, which takes a certain commitment.',
      },
      {
        type: 'paragraph',
        text: 'In week 4 I said Mike wins in week 5 and goes above .500 for the first time all season. He beat Bree 122.1 to 95.1 and he’s 3-2. Correct, and I’d like that one carved into something.',
      },
      {
        type: 'paragraph',
        text: 'And there’s one more, which I’m voiding rather than collecting, because it turns out I have standards. I predicted James would start a different kicker this week, and he did — Cam Little, eight points, perfectly adequate.',
      },
      {
        type: 'paragraph',
        text: 'But Carolina was on bye. Fitzgerald was projected for nothing before a ball had been kicked, so he was leaving that lineup regardless of what he’d done to James the week before. That wasn’t a prediction. That was me reading a calendar out loud in an authoritative voice, and I am not taking the credit for it.',
      },
      { type: 'heading', text: 'The Rest Of The Carnage' },
      {
        type: 'paragraph',
        text: 'Bree scored 95.1, the lowest total anybody posted this week, and lost by 27.0. Both of those come with awards attached that I’m not going to stand here and dwell on, because three weeks ago she was 3-1 and holding a top-three seed.',
      },
      {
        type: 'paragraph',
        text: 'Michael Wilson gave her 5.28 on a 14.02 projection. Sometimes an entire roster declines at the same time and there’s nothing in the methodology to blame for it. This isn’t a trend, it’s a Sunday.',
      },
      {
        type: 'paragraph',
        text: 'Jesse fell five places, fifth to tenth, which is Free Fallin’ and a brutal way to spend seven days. He got 29.3 and the receiver crown out of Christian Watson against an 11.53 projection and still lost by 6.0, because Tyson Bagent handed him 3.2 on an 18.9 projection and Chase Brown handed him 5.5 on a 15.3.',
      },
      {
        type: 'paragraph',
        text: 'In week 1 I called this the most dangerous roster in the league. It’s currently tenth. I’m carrying that prediction into week 6 the way a man carries a houseplant he’s already killed.',
      },
      {
        type: 'paragraph',
        text: 'Evan’s the one who beat him, with 134.9, and sits at 2-3. In week 4 I predicted he’d score 130 or more and lose again before the season was out, on the grounds that with Evan this isn’t luck, it’s a genre. He scored 134.9 and won. That prediction’s technically still breathing and it’s already humiliating me in public.',
      },
      { type: 'heading', text: 'FINDINGS' },
      {
        type: 'paragraph',
        text: 'So here’s where the experiment stands. Twelve records fell in a single afternoon: the best player performance, the biggest overshoot, the biggest shortfall, the highest combined score, the highest losing score, the lowest winning score, the narrowest win, the narrowest defeat, the best waiver pickup, and three position crowns.',
      },
      {
        type: 'paragraph',
        text: 'Five weeks into a season that’s supposed to be settling down, my record book is mostly crossings-out and marginalia. I’m going to have to buy a second one, which I resent more than any individual result in it.',
      },
      {
        type: 'paragraph',
        text: 'Three calls for week 6, and I’ve read the bye schedule first this time, because a scientist is permitted to make a given error precisely once.',
      },
      {
        type: 'paragraph',
        text: 'Colin starts a different quarterback. New Orleans is playing this week — I checked with my own eyes before typing it, which isn’t something I ever expected to be proud of.',
      },
      {
        type: 'paragraph',
        text: 'Tyler finishes this regular season with more points than anybody in the league and doesn’t finish first, because he has the roster and doesn’t appear to have the stomach that goes with it.',
      },
      {
        type: 'paragraph',
        text: 'And Keshia’s 191.3 stands as the highest score anybody posts all year. I made that exact claim in week 1 about a different number, which Doug then drove over on Sunday in front of everybody, so by all means write it down and bring it back to me in January.',
      },
      {
        type: 'paragraph',
        text: 'The laboratory is closed. Go away and be better at this.',
      },
    ],
  },
  {
    slug: 'week-5-one-running-back-holds-the-table',
    series: 'miracles',
    week: 5,
    title: 'One Running Back Is Holding Up The Entire Table',
    summary:
      'Jay trails Justin by sixteen and has one man left: Kyren Williams, projected for exactly enough. If he gets there, Jay is alone at 4-1. If not, as many as eight of you are 3-2. Doug has the week’s high score and needs Matthew Stafford held under 13.8 to keep it worth anything.',
    publishedAt: '2026-10-12',
    published: true,
    coverImage: '/recaps/week-5-miracles.jpg',
    coverAlt:
      'A lone football player silhouetted at the mouth of a stadium tunnel, waiting to walk out onto an empty floodlit field.',
    author: BURNER,
    predictions: [
      {
        id: 'jay-alone-at-4-1',
        claim: 'Kyren Williams clears the gap. Jay beats Justin and is alone at the top at 4-1.',
        verdict: 'correct',
        resolvedWeek: 5,
        resolution:
          'Williams went for 16.6 against a projection of 16.07. He cleared it by '
          + 'half a point and Jay won by 0.58, the narrowest margin ever recorded '
          + 'in this league.',
      },
      {
        id: 'keshia-beats-doug',
        claim: 'Keshia wins. Matthew Stafford clears 13.8 and Doug goes to 1-4 with 171.8 on the board.',
        verdict: 'correct',
        resolvedWeek: 5,
        resolution:
          'Stafford went for 33.32, Keshia won by 18.5 and Doug is 1-4. The only '
          + 'thing I missed was his final: 172.8 rather than 171.8, and that one '
          + 'point is the difference between a loss and the highest losing score '
          + 'in league history.',
      },
      {
        id: 'jesse-catches-evan',
        claim: 'Jesse wins. Josh Allen and Dalton Kincaid find the 24.7, and Evan loses a third straight Monday.',
        verdict: 'wrong',
        resolvedWeek: 5,
        resolution:
          'Allen did his half of it, 33.5 worth. Kincaid managed 3.2 on a 6.99 '
          + 'projection, Jesse lost by 6.0, and Evan won his first Monday of the '
          + 'season.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Four of you started this week at 3-1.',
      },
      {
        type: 'paragraph',
        text: 'Tyler’s game is finished and he is on the wrong end of it. Bree trails by 46.6. Colin trails by 54.7. Jay trails by sixteen and has exactly one running back left.',
      },
      {
        type: 'paragraph',
        text: 'So here is the state of the experiment on Monday morning. The top of the table, the bottom of the table and the highest score of the week are all sitting in one stadium in Inglewood, and not one of the people who care can do a thing about any of it.',
      },
      {
        type: 'paragraph',
        text: 'Bills at Rams, 8:15 Eastern on ESPN and ABC, SoFi Stadium. Buffalo is 3-1, Los Angeles is 2-2 and favored by three and a half, and the total is 54.5, which is the sportsbooks’ way of saying they expect a great deal of screaming. Six of you have a player in it. Ten of you have something riding on it.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'I am required to be organized for one paragraph and I resent it. Exactly one row on this board is finished.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Nobody Knows', topScore: 171.8, bottom: 'All Bark, All Bite', bottomScore: 158.0, note: 'Doug has nobody. Keshia has Stafford.' },
          { top: 'Soft Tissue Issues', topScore: 146.0, bottom: 'Tyler’s Talented Team', bottomScore: 130.5, note: 'over — nobody left' },
          { top: 'Da Reigning Champ', topScore: 134.2, bottom: 'Nix Pix a Puka Six', bottomScore: 79.5, note: 'Colin has Puka Nacua and James Cook' },
          { top: 'PKM Playmakers', topScore: 122.1, bottom: 'Bree’s Badass Boys', bottomScore: 75.5, note: 'Bree has Davante Adams' },
          { top: 'Burrow My Burden', topScore: 116.9, bottom: 'Mr. Anderson', bottomScore: 92.2, note: 'Coleman and Higbee vs Allen and Kincaid' },
          { top: 'Substation Superstars', topScore: 112.7, bottom: 'Dad Bod', bottomScore: 96.6, note: 'Justin has nobody. Jay has Kyren Williams.' },
        ],
      },
      { type: 'heading', text: 'THE MIRACLE: Jay Needs Kyren Williams To Hit His Projection. Exactly His Projection.' },
      {
        type: 'paragraph',
        text: 'Substation Superstars 112.7, Dad Bod 96.6. Justin’s roster is finished. Jay has one man left, Kyren Williams, projected 16.1. The gap is sixteen and change. ESPN has run every model it owns and has Jay winning this by one tenth of a point.',
      },
      {
        type: 'paragraph',
        text: 'One tenth. That is not a forecast. That is a coin balanced on its edge wearing a lab coat.',
      },
      {
        type: 'paragraph',
        text: 'Now here is why the whole league should be watching a single running back. Tyler cannot win. Bree needs Davante Adams to score 46.7 on his own. Colin needs 54.8 between two men. If Kyren clears sixteen, Jay is 4-1 and alone at the top of this league. If he does not, as many as eight of you are 3-2, and the standings stop being a table and become a group photo.',
      },
      {
        type: 'paragraph',
        text: 'Last week Kyren put up 31.7 and took the running back crown. Jay needs about half of that. Half. I have seen this man do the whole thing in one game and Jay is asking for a cutting.',
      },
      {
        type: 'paragraph',
        text: 'And Justin. Justin spent three weeks starting the best player in the league and losing. Tonight he gets to sit with a finished roster and watch somebody else’s running back decide whether his second win is real. Justin, welcome to the observation deck. Evan can show you where the bad coffee is. He has been up here two Mondays running.',
      },
      {
        type: 'paragraph',
        text: 'One more thing, for the record. Two weeks ago I said Tyler would be alone at the top of this table by week 5. Tyler trails James 146.0 to 130.5 and neither of them has a player left. If anybody is alone up there on Wednesday, it is Jay, and the only man who can put him there plays for the Rams.',
      },
      { type: 'heading', text: 'THE BAD BEAT IN WAITING: Doug Needs Matthew Stafford Held Under 13.8' },
      {
        type: 'paragraph',
        text: 'Doug has 171.8. It is the highest score in the league this week by a distance. Last week Doug had the lowest. The man has gone from the bottom of the instrument to the top of it in seven days, which in my field is called a calibration error and in his is called Sunday.',
      },
      {
        type: 'paragraph',
        text: 'Doug’s roster is finished. Keshia has 158.0, the second-best score in the league, and one man left: Matthew Stafford, projected 23.5. Doug needs the Rams’ quarterback held under 13.8 points. ESPN has Keshia winning by 9.7.',
      },
      {
        type: 'paragraph',
        text: 'Both of them are 1-3. The two highest-scoring rosters of the week are playing each other, and one of them leaves this building 1-4 having outscored ten other people. That is not a fantasy matchup. That is two people setting the lab on fire and only one of them being allowed out of the building.',
      },
      {
        type: 'paragraph',
        text: 'Here is what Doug is rooting for, because it is strange. He needs the Rams to move the ball without throwing it. He needs Kyren Williams to carry the whole night, which is precisely what Jay needs, so for three hours Doug and Jay are lab partners. Keshia needs the opposite: Stafford to Puka Nacua, Stafford to Davante Adams, every one of them paying her and helping Colin and Bree in a way that has stopped mattering.',
      },
      {
        type: 'paragraph',
        text: 'If Stafford finds 13.8, Doug posts 171.8 and goes 1-4. I want everyone to understand that I will not be letting that go on Tuesday.',
      },
      { type: 'heading', text: 'THE ONE WITH PLAYERS ON BOTH SIDES: Evan Has Somebody Left. Finally.' },
      {
        type: 'paragraph',
        text: 'Burrow My Burden 116.9, Mr. Anderson 92.2. Evan leads by 24.7, and for the first Monday in three he is not merely a spectator at his own experiment. He has Keon Coleman, projected 7.3, and Tyler Higbee, projected 2.7. Jesse has Josh Allen, projected 23.3, and Dalton Kincaid, projected 7.0.',
      },
      {
        type: 'paragraph',
        text: 'Run the arithmetic and the projections leave Evan ahead by 4.4. That is one Josh Allen rushing touchdown. That is one Josh Allen afternoon jog.',
      },
      {
        type: 'paragraph',
        text: 'And Buffalo is short at receiver. Joshua Palmer is out with a shoulder, DJ Moore is questionable after missing Thursday and Friday, and rookie Skyler Bell is active because there is nobody else to activate. That should mean more targets for Keon Coleman, who belongs to Evan. Every one of them is thrown by Josh Allen, who belongs to Jesse. Evan’s best hope tonight is a supply line that runs straight through the enemy’s warehouse.',
      },
      {
        type: 'paragraph',
        text: 'Jesse started this season as the roster I called the most dangerous in the league. He is 2-2. A win puts him back at .500 and drags one more name into the 3-2 pileup. A loss and Jesse is 2-3 and I owe that column an apology.',
      },
      {
        type: 'paragraph',
        text: 'There is also a debt of mine riding on this. I said last Tuesday that Evan would score 130 and lose again before the season is out. Coleman and Higbee need 13.1 between them to get him there. If they find it and Allen finds more, I collect early, and Evan collects nothing at all.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'James leads Tyler 146.0 to 130.5 and both rosters are empty. Last week James lost to two kickers. This week he is beating the man I had penciled in at the top of the league, and I would like to formally hand that prediction to the coroner.',
      },
      {
        type: 'paragraph',
        text: 'Mike leads Bree 122.1 to 75.5. Bree needs 46.7 from Davante Adams, projected 13.3. Last Tuesday I said Mike wins in week 5 and climbs above .500 for the first time all year. Davante Adams is the last thing standing between me and that receipt, and he needs the game of his life to stop it.',
      },
      {
        type: 'paragraph',
        text: 'Chenell leads Colin 134.2 to 79.5. Colin has Puka Nacua, off the injury report and coming off nine catches for 125 yards in his return last week, and James Cook. He needs 54.8 from the pair. Colin’s team is called Nix Pix a Puka Six. Tonight he needs roughly nine of them.',
      },
      { type: 'heading', text: 'WHAT I THINK HAPPENS' },
      {
        type: 'paragraph',
        text: 'On the record, to be read back to me in about thirty hours:',
      },
      {
        type: 'paragraph',
        text: 'Kyren Williams clears sixteen. Jay beats Justin and is alone at 4-1, and the group photo never gets taken.',
      },
      {
        type: 'paragraph',
        text: 'Keshia wins. Stafford finds 13.8 before the fourth quarter, and Doug goes 1-4 holding 171.8 points, which is a sentence I have been waiting all morning to write in the future tense.',
      },
      {
        type: 'paragraph',
        text: 'And Jesse catches Evan. I am going against the model on this one. Josh Allen in a game with a total of 54.5 does not stop at 23, and Evan spends a third straight Monday night learning that having players left is not the same as having enough.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Doug and Jay, root for the run. Keshia, root for the pass. Evan and Jesse, you both need Josh Allen tonight for completely opposite reasons, so I would recommend separate rooms.',
      },
    ],
  },
  {
    slug: 'week-4-two-kickers-one-game',
    series: 'recap',
    week: 4,
    title: 'James Lost To Two Kickers In The Same Football Game',
    summary:
      'Ryan Fitzgerald missed two extra points. Jake Bates made everything he looked at. James lost by 8.7 to the man on the other side of the field, then found out the trade that looked like the culprit had actually kept it close. Bree put up 162.4, Tyler came back from 90 down, and Mike owned the best quarterback and the best receiver in football for one afternoon.',
    publishedAt: '2026-10-06',
    published: true,
    coverImage: '/recaps/week-4.jpg',
    coverAlt:
      'A placekicker silhouetted at the end of his follow-through as the ball sails wide of an upright under floodlights.',
    author: BURNER,
    predictions: [
      {
        id: 'james-new-kicker',
        claim: 'James is starting a different kicker in week 5. Ryan Fitzgerald does not survive the week.',
        // ⚠️ NOT A PREDICTION, and it would have scored as a hit. Carolina was
        // on bye in week 5: Fitzgerald carried a 0.00 projection before a ball
        // was kicked, down from 8.35 the week before, so he was coming out of
        // that lineup whether or not he had missed two extra points. The
        // schedule had already decided it.
        verdict: 'void',
        resolvedWeek: 5,
        resolution:
          'Void, and not because it was wrong. Carolina was on bye in week 5. '
          + 'Fitzgerald was projected 0.00 before a ball was kicked, so he was '
          + 'leaving that lineup whatever his extra points had done. I wrote '
          + 'down a certainty and presented it as a call. The instrument was '
          + 'reading the calendar.',
      },
      {
        id: 'mike-above-500',
        claim: 'Mike wins in week 5 and is above .500 for the first time all season.',
        verdict: 'correct',
        resolvedWeek: 5,
        resolution:
          'Mike beat Bree 122.1 to 95.1 behind a 47.46 from Drake Maye, and is 3-2.',
      },
      {
        id: 'evan-bad-beat-again',
        claim: 'Evan scores 130 or more and loses again before the season is out.',
        verdict: 'correct',
        resolvedWeek: 10,
        resolution:
          'Week 10: Evan scored 140.4 and lost to James by 86.0, which is The Bad Beat '
          + 'and a six-week-old receipt finally cashed.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. This week a fantasy matchup was decided by two kickers standing on opposite sidelines of the same football game.',
      },
      {
        type: 'paragraph',
        text: 'One of them made everything. The other one missed two extra points. James owned the wrong one.',
      },
      {
        type: 'paragraph',
        text: 'The kicker gap was 10.0. The margin was 8.7. I have run the numbers through the centrifuge three times and they keep coming out the same shape, which is the shape of a man staring at a ceiling at one in the morning.',
      },
      { type: 'heading', text: 'PANTHERS 32, LIONS 26 — The Sunday Night Ledger' },
      {
        type: 'paragraph',
        text: 'Three managers in this league had a stake in Sunday Night Football, and every one of them got a different movie.',
      },
      {
        type: 'paragraph',
        text: 'Mike got Tetairoa McMillan: 14 catches, 192 yards, two touchdowns, 38.2 fantasy points against a 13.5 projection. The best player in the league this week and The Prime Specimen, The One Man Army and Fantasy Nostradamus all at once, which is three awards for one receiver and the most decorated afternoon any human has had in this building.',
      },
      {
        type: 'paragraph',
        text: 'James got Ryan Fitzgerald, who lined up for the extra point after McMillan’s first touchdown and missed it, then lined up for the extra point after McMillan’s second touchdown and missed that too. In this league a missed extra point is not a zero. It is a minus one. So every time Mike’s receiver scored, James’s kicker walked out and took a point off James’s total.',
      },
      {
        type: 'paragraph',
        text: 'And Justin got Jake Bates. Four field goals from 54, 43, 41 and 26 yards, both extra points, nothing missed, 16.0 points. That is more than Trevor Lawrence scored for James. It is more than Christian McCaffrey scored for James. It is nearly four times what Ja’Marr Chase scored for James. A kicker on the losing team outscored James’s quarterback, his running back and his best receiver, from forty yards behind the play.',
      },
      {
        type: 'paragraph',
        text: 'Then there was the fourth quarter. With 8:59 left Carolina faced fourth-and-4 at the Detroit 37, which is about a 54-yard field goal, and a field goal of fifty-plus pays five points in this league. Carolina had watched its kicker all evening. Carolina went for it. They converted, and James received nothing for the trouble.',
      },
      {
        type: 'paragraph',
        text: 'Which brings us to 3:38 left, with Justin ahead by four tenths of a point and Detroit driving. Goff found Sam LaPorta in the seam from eight yards out, which is 7.3 points for a tight end in this league, and Bates added the extra point. Justin’s lead went from 0.4 to 8.7 on one snap and one kick, and those are the final numbers.',
      },
      {
        type: 'paragraph',
        text: 'For the NFL that touchdown pulled Detroit within six. For James it was the end. Detroit got the ball back, failed on fourth-and-13 with two minutes left, and Carolina knelt it out while James did the arithmetic on two missed extra points. Fitzgerald made both his field goals and finished with 6.0. Bates finished with 16.0.',
      },
      { type: 'heading', text: 'CHIEFS 30, RAIDERS 27 — Bree Had Both Halves Of The Box Score' },
      {
        type: 'paragraph',
        text: 'Kansas City is 4-0 and Las Vegas has its first loss, and Bree finished the afternoon having been right twice. Kenneth Walker III ran for 175 yards and two scores, including a 76-yarder, worth 30.4 points. Kirk Cousins, on the other side, put up 27.6. Bree had the running back who beat the Raiders and the quarterback who lost to him, and she collected on both. That is not picking a side. That is owning the casino.',
      },
      {
        type: 'paragraph',
        text: 'And Cousins threw a touchdown pass to Brock Bowers, who as of this week belongs to James. Hold that thought.',
      },
      { type: 'heading', text: 'COWBOYS 34, TEXANS 30 — Seventeen Catches' },
      {
        type: 'paragraph',
        text: 'CeeDee Lamb caught 17 passes for 189 yards and a touchdown on 21 targets, the last of them the go-ahead score with 43 seconds left, and Jay’s 32.8 from him was the third-best performance in the league. Chenell got 28.8 from Javonte Williams in the same game and lost anyway, which is the theme of Chenell’s week. Bree’s C.J. Stroud threw for 347 and two scores on the losing side, and Colin’s Nico Collins, back off IR, put up 27.3 for Houston. Four managers, one shootout, and the only one who lost was the one who had a Cowboy.',
      },
      { type: 'heading', text: 'PATRIOTS 29, BILLS 26 — The Other Half Of Mike’s Day' },
      {
        type: 'paragraph',
        text: 'New England upset Buffalo and Drake Maye put up 33.2 for Mike, the best quarterback score in the league. Add McMillan and Mike owned the QB King and the WR King in the same week. Two weeks ago this man scored 55.4 and I told you it was a floor. I would like the laboratory to note that the floor now has two crowns on it.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'Everything is final. I can say that this week, and you have no idea how good it feels.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Bree’s Badass Boys', topScore: 162.4, bottom: 'Mr. Anderson', bottomScore: 111.8, note: 'week high' },
          { top: 'Nix Pix a Puka Six', topScore: 157.5, bottom: 'Nobody Knows', bottomScore: 99.5 },
          { top: 'Dad Bod', topScore: 155.1, bottom: 'Da Reigning Champ', bottomScore: 126.1 },
          { top: 'PKM Playmakers', topScore: 141.6, bottom: 'All Bark, All Bite', bottomScore: 103.0 },
          { top: 'Tyler’s Talented Team', topScore: 141.2, bottom: 'Burrow My Burden', bottomScore: 130.9 },
          { top: 'Substation Superstars', topScore: 121.1, bottom: 'Soft Tissue Issues', bottomScore: 112.4, note: 'decided on Sunday night' },
        ],
      },
      { type: 'heading', text: 'The Trade Looks Like The Culprit. It Was The Only Thing Keeping It Close.' },
      {
        type: 'paragraph',
        text: 'There is a wrinkle, and it is the first place anybody would look. Midweek James sent Rome Odunze and Colston Loveland to Justin for Brock Bowers. Then he lost to Justin. Odunze started for Justin and scored 12.4. So the natural theory, the one any of us would have at one in the morning, is that James traded away the margin.',
      },
      {
        type: 'paragraph',
        text: 'I tested it. Bowers scored 17.6 for James, touchdown from Bree’s quarterback included. Undo the trade and James’s tight end is Loveland, who scored 8.7 on Justin’s bench. Give James the most generous version possible and let him start Odunze over Dontayvion Wicks too. He finishes with about 112.6, essentially what he scored. Meanwhile Justin gets Bowers back in place of Odunze, which is worth 5.2 more. Without the trade, James loses by roughly 13.7.',
      },
      {
        type: 'paragraph',
        text: 'The trade did not lose James this game. The trade is the reason it was close enough to hurt. The hypothesis was sound. The specimen simply did not do it.',
      },
      {
        type: 'paragraph',
        text: 'And here is the part I enjoy. Last week Justin benched Brock Bowers while he scored 22.6, started Mark Andrews for 3.9 instead, and then traded Bowers away. This week Justin won with the lowest winning score of the week, The Cat Burglar, and the closest game of the week, The Photo Finish, and his tight end won the TE crown. It was not Bowers. It was LaPorta. Justin did not need to be right about Bowers. He only needed to be right about which kicker to own.',
      },
      {
        type: 'paragraph',
        text: 'If James wants to know where the 8.7 actually went, it is on his bench, and I say this gently, because the Sunday morning numbers backed him. Jameis Winston scored 26.0 there against Lawrence’s 15.1. Tyler Allgeier scored 11.9 there against Wicks’s 3.3. Swap Allgeier in alone and James loses by 0.1. Swap Winston in alone and he wins. Both calls followed the projections and both were reasonable, which is the cruelest sentence I can write about either of them.',
      },
      { type: 'heading', text: 'Tyler Was Down 90.4 And Never Looked Worried' },
      {
        type: 'paragraph',
        text: 'Monday I said Tyler wins, and he did. Bijan Robinson put up 27.2 on his own, nearly the whole 29.1 Tyler needed, and Tyler beat Evan 141.2 to 130.9. During Sunday afternoon Tyler trailed by 90.4, which earned him Sweatin’ It Out. He also left Aaron Rodgers on his bench for 30.0, which earned him The Understudy, and he won anyway. That is the most expensive comfortable win I have recorded in this laboratory.',
      },
      {
        type: 'paragraph',
        text: 'Evan, meanwhile, is now the most consistent man in science. The Bad Beat for scoring 130.9 and losing. The Bench Bum for leaving 22.8 behind, with Cam Ward, Carnell Tate and Jalon Daniels all over fifteen on the shelf. And The Control Group, for finishing 1.8 from his projection. He did exactly what the model said he would, and the model said he would lose. Two Mondays running he has sat with a finished roster and watched someone else’s players decide his week. This time he lost by 10.3.',
      },
      { type: 'heading', text: 'Bree Put Up 162.4 And Took My Prediction With It' },
      {
        type: 'paragraph',
        text: 'Slay Girl Slay: seven of Bree’s starters beat their projection. Then on Monday night Alvin Kamara put up 20.3 on a 9.2 projection, the week’s top score went to Bree, and I owe her an apology.',
      },
      {
        type: 'paragraph',
        text: 'I said on Monday that Colin would finish with the week’s top score. Tyler Shough did exactly what I asked: 17.9, more than the 15.6 Colin needed to pass Jay. Colin got to 157.5, won The Mastermind for finishing 1.9 off his best possible lineup, and still came second, because I wrote off Bree as “less likely.” Bree beat Jesse by 50.5 and moved to 3-1. I wrote her off. That is the second time this season she has made me mark my own paper down, and I am starting to suspect she reads this.',
      },
      { type: 'heading', text: 'The Rest Of The Lab' },
      {
        type: 'paragraph',
        text: 'Jay beat Chenell 155.1 to 126.1 behind Kyren Williams’ 31.7, the RB crown, and won The Waiver Wire Wizard for Ollie Gordon II’s 17.0. Ollie Gordon scored that 17.0 on Jay’s bench. The award is for picking him up, which Jay did beautifully. Starting him was a separate exam. Chenell slides from third to sixth, Free Fallin’, with Kyle Monangai’s 27.5 sitting on her bench, the second-biggest bench score in the league.',
      },
      {
        type: 'paragraph',
        text: 'Keshia lost to Mike 141.6 to 103.0 and won The Socialist, with only 16.6 between her best starter and her worst. Total equality, achieved by having nobody break out. Saquon Barkley gave her 1.5 on a 13.4 projection, and Will Reichard won the kicker crown with 17.0 for her, which this week makes Keshia an authority on kickers and James a cautionary tale.',
      },
      {
        type: 'paragraph',
        text: 'Doug had the lowest score in the league at 99.5, The Dumpster Fire, lost by 58.0 for The Public Execution, and made nine roster moves for The Galaxy Brain. His week started with two quarterbacks going to IR, which is not material and I will not make it material. What I will say is that nine moves is not forty, and I am watching.',
      },
      {
        type: 'paragraph',
        text: 'Jesse lost by 50.5 and is 2-2. His Chris Olave did his job, 15.6 on Monday against a 15.1 projection. It was just never going to be enough.',
      },
      { type: 'heading', text: 'THE FINDINGS' },
      {
        type: 'paragraph',
        text: 'Four of you are 3-1: Tyler, Jay, Bree and Colin. Four are 2-2. Four are 1-3, and one of them, Justin, finally has a win to show for having the best player in the league.',
      },
      {
        type: 'paragraph',
        text: 'The ledger. Justin wins in week 4: correct, and I am going to be insufferable about it. Tyler beats Evan: correct. Doug posts the week’s lowest score: correct, though I take no pleasure in that one. Colin takes the top score: wrong, Bree, see above. Jesse leaves twenty on the bench and wins anyway: wrong, he lost both weeks it had to happen in, and that call is dead. Tyler alone at the top by week 5: still alive, sharing first with three people and one week left. Mike not finishing last: aging beautifully.',
      },
      {
        type: 'paragraph',
        text: 'Three new ones, said with the confidence of a man who went three for five this week and is choosing to round up.',
      },
      {
        type: 'paragraph',
        text: 'James starts a different kicker in week 5. Ryan Fitzgerald does not survive the week. Mike wins in week 5 and goes above .500 for the first time all year. And Evan scores 130 again and loses again before this is over, because with Evan that is not bad luck, it is a pattern.',
      },
      {
        type: 'paragraph',
        text: 'Week five begins Thursday. Make your extra points.',
      },
    ],
  },
  {
    slug: 'week-4-evan-has-nobody-left-again',
    series: 'miracles',
    week: 4,
    title: 'Evan Has Nobody Left. Again.',
    summary:
      'For the second Monday running, Evan leads with an empty roster and a stranger holds the matches. He is up 29.0 on Tyler, and Tyler has Bijan Robinson and Drake London in New Orleans tonight. Everything still alive in this league is in one dome.',
    publishedAt: '2026-10-05',
    published: true,
    coverImage: '/recaps/week-4-miracles.jpg',
    coverAlt:
      'A lone figure silhouetted in empty stadium seats under floodlights, head bowed, waiting.',
    author: BURNER,
    predictions: [
      {
        id: 'tyler-catches-evan',
        claim: 'Tyler wins. Bijan Robinson and Drake London find the 29.1 points between them.',
        verdict: 'correct',
        resolvedWeek: 4,
        resolution: 'Bijan Robinson scored 27.2 on his own. Tyler won 141.2 to 130.9.',
      },
      {
        id: 'colin-week-high',
        claim: 'Colin finishes with the highest score of week 4. Tyler Shough clears the 15.6 he needs to pass Jay.',
        verdict: 'wrong',
        resolvedWeek: 4,
        resolution: 'Shough scored 17.9 and Colin passed Jay with 157.5, but Kamara put up 20.3 and Bree finished on 162.4.',
      },
      {
        id: 'doug-week-low',
        claim: 'Doug finishes week 4 with the lowest score in the league, Penix or no Penix.',
        verdict: 'correct',
        resolvedWeek: 4,
        resolution: 'Doug finished on 99.5, the lowest score of the week.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. I have seen this experiment before.',
      },
      {
        type: 'paragraph',
        text: 'Last Monday, Evan led by 3.3 with nobody left to play and spent the evening watching another man’s quarterback decide his week. This Monday, Evan leads by 29.0. With nobody left to play. And another man’s running back and wide receiver deciding his week.',
      },
      {
        type: 'paragraph',
        text: 'The lead is nearly nine times bigger. The situation is identical. In science we call that replication, and it is the most exciting word in the discipline. Evan is going to call it something else.',
      },
      {
        type: 'paragraph',
        text: 'Three matchups are still alive. All three are being settled tonight in New Orleans, Falcons at Saints, 8:15 Eastern on ESPN. Both teams are 1-2, the Saints are favored by a point and a half, and five of you have at least one man in that building.',
      },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'I am obliged to be organized for one moment. Nothing in the bottom three rows is final.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Dad Bod', topScore: 155.1, bottom: 'Da Reigning Champ', bottomScore: 126.1, note: 'over — nobody left' },
          { top: 'PKM Playmakers', topScore: 141.6, bottom: 'All Bark, All Bite', bottomScore: 103.0, note: 'over — nobody left' },
          { top: 'Substation Superstars', topScore: 121.1, bottom: 'Soft Tissue Issues', bottomScore: 112.4, note: 'over — nobody left' },
          { top: 'Burrow My Burden', topScore: 130.9, bottom: 'Tyler’s Talented Team', bottomScore: 101.9, note: 'Evan has nobody. Tyler has Bijan and Drake London.' },
          { top: 'Bree’s Badass Boys', topScore: 142.1, bottom: 'Mr. Anderson', bottomScore: 96.2, note: 'Kamara vs Olave' },
          { top: 'Nix Pix a Puka Six', topScore: 139.6, bottom: 'Nobody Knows', bottomScore: 75.8, note: 'Shough vs Penix and Juwan Johnson' },
        ],
      },
      { type: 'heading', text: 'THE MIRACLE: Evan Needs Bijan Robinson And Drake London Held Under 29.1, Combined' },
      {
        type: 'paragraph',
        text: 'Burrow My Burden 130.9, Tyler’s Talented Team 101.9. Evan’s roster has finished. Every specimen he owns has been weighed, measured and returned to the freezer. He cannot add a decimal.',
      },
      {
        type: 'paragraph',
        text: 'Tyler has two men left, and they are the two best things the Atlanta Falcons own. Bijan Robinson, projected 19.5. Drake London, projected 13.7. That is 33.2 of projection chasing a 29.0 deficit, which means ESPN currently believes Tyler wins this by about four points, and that Evan’s 130.9 is about to become the most elaborate losing score in the building.',
      },
      {
        type: 'paragraph',
        text: 'Here is what makes it worse. The last time these two men played a football game, on Thursday night against Green Bay, Bijan ran for 194 yards and two touchdowns and Drake London caught nine of ten targets for another 194. That is 407 yards from scrimmage between them in one evening. Tyler needs roughly a third of that.',
      },
      {
        type: 'paragraph',
        text: 'And the Saints are thin in exactly the wrong places for Evan. Kaden Elliss is out. Carl Granderson and Anfernee Jennings are out. Pete Werner is questionable with a shoulder. New Orleans is walking into this game short a starting linebacker and two edge rushers, against a man who just ran for nearly two hundred yards. I am not a defensive coordinator. I do not need to be one to read that.',
      },
      {
        type: 'paragraph',
        text: 'So let us state precisely what Evan is rooting for. He needs the Saints to bottle up a running back coming off 194 rushing yards with half a linebacker room, and he needs Michael Penix Jr. to look at Drake London all night and decide, for reasons of his own, to throw it somewhere else. Twenty-nine points. That is the ceiling on two players who cleared it comfortably last time they took the field.',
      },
      {
        type: 'paragraph',
        text: 'Evan, the laboratory notes that you have now built a lead and then handed the stopwatch to someone else in consecutive weeks. That is not bad luck. That is a methodology. You are the only man in this league who finishes his Sunday early and then has to watch a Monday he has no players in like it is a hostage video.',
      },
      {
        type: 'paragraph',
        text: 'And Tyler, I would remind you, is the man I said would be alone at the top of this table by week 5. That prediction lives or dies in this game. I have a personal interest and I am declaring it.',
      },
      { type: 'heading', text: 'THE DUET: Doug Needs His Tight End To Score Off Colin’s Quarterback' },
      {
        type: 'paragraph',
        text: 'Colin leads Doug 139.6 to 75.8. That is a gap of almost sixty-four points, and I would normally file it under formalities, except for the shape of what is left.',
      },
      {
        type: 'paragraph',
        text: 'Colin has Tyler Shough, projected 23.1, who is third in the NFL in passing yards and passing touchdowns through three games and threw four of them last week. Doug has Michael Penix Jr., projected 17.9, the man throwing to Tyler’s guys. And Doug has Juwan Johnson, projected 8.6.',
      },
      {
        type: 'paragraph',
        text: 'Juwan Johnson is a New Orleans Saint. Juwan Johnson catches passes from Tyler Shough.',
      },
      {
        type: 'paragraph',
        text: 'Sit with that. Every time Doug’s tight end catches the ball, Colin’s quarterback gets paid for throwing it. Doug’s offense tonight is, in part, a subsidy program for the man beating him. He cannot root for his own player without also rooting for his opponent. This is the fantasy football equivalent of a man paying his own ransom.',
      },
      {
        type: 'paragraph',
        text: 'Doug needs Penix and Johnson to outscore Shough by about sixty-four. With Noah Fant questionable, Johnson may see more of the ball than usual, and that is the most hope I can responsibly offer, and it comes with Shough attached.',
      },
      { type: 'heading', text: 'THE SIDE BET: Colin Is Chasing The Week’s Top Score' },
      {
        type: 'paragraph',
        text: 'Here is the subplot nobody is watching. The highest score of the week right now is Jay’s 155.1. Colin sits at 139.6 with Shough still to come. He needs 15.6 from a quarterback projected for 23.1.',
      },
      {
        type: 'paragraph',
        text: 'Bree is the other contender. She is at 142.1 and needs 13.1 from Alvin Kamara, projected 9.2, who is about to carry the Saints backfield with Travis Etienne on injured reserve. Less likely. Not impossible. Kamara has never needed an invitation to a workload.',
      },
      { type: 'heading', text: 'THE LONG SHOT: Jesse Needs Chris Olave To Do Something Historically Interesting' },
      {
        type: 'paragraph',
        text: 'Bree leads Jesse 142.1 to 96.2. Jesse has Chris Olave, projected 15.1. Bree has Kamara, projected 9.2. Jesse needs Olave to outscore Kamara by forty-six points, which is not a stat line, it is a career. A loss puts the man I once called the most dangerous roster in the league at 2-2, and I am going to need a moment with that column.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Justin leads James 121.1 to 112.4 and both rosters are empty, so it is over in everything but the database. Last Tuesday I wrote that Justin wins a game in week 4 because a team that starts the best player in the league and goes 0-3 is not bad, it is haunted. The exorcism is scheduled for when ESPN closes the week, and I will be collecting on it.',
      },
      {
        type: 'paragraph',
        text: 'Jay has put 155.1 on Chenell’s 126.1, the highest score of the week so far. Mike has 141.6 against Keshia’s 103.0, and Mike, who walked into this week with the fewest points in the league by nearly fifty, is sitting on the third-highest score of the week. I said the 55.4 was a floor. I am saying it louder now.',
      },
      { type: 'heading', text: 'WHAT I THINK HAPPENS' },
      {
        type: 'paragraph',
        text: 'On the record, to be quoted back at me in roughly thirty hours:',
      },
      {
        type: 'paragraph',
        text: 'Tyler wins. Bijan and London find twenty-nine points between them before the fourth quarter starts, and Evan spends a second consecutive Monday night as a spectator at his own experiment.',
      },
      {
        type: 'paragraph',
        text: 'Colin takes the week’s top score. Shough clears 15.6 and passes Jay, and some of it comes on throws to Juwan Johnson, which Doug will have to watch.',
      },
      {
        type: 'paragraph',
        text: 'And Doug finishes with the lowest score of the week. Penix may have a lovely night. It will not be lovely enough.',
      },
      {
        type: 'paragraph',
        text: 'Kickoff is 8:15. Evan, put the phone in another room. It will not help, but the readings will be cleaner.',
      },
    ],
  },
  {
    slug: 'week-3-a-backup-rearranged-your-league',
    series: 'recap',
    week: 3,
    title: 'A Thirty-Eight-Year-Old Backup Rearranged Your Entire League',
    summary:
      'Case Keenum decided three matchups from the bench of a manager who did not start him. Jesse needed a defense to save him and got a zero. Seven of you are now 2-1, which is the least useful thing a table has ever told me.',
    publishedAt: '2026-09-29',
    published: true,
    coverImage: '/recaps/week-3.jpg',
    coverAlt:
      'A packed line of football players silhouetted shoulder to shoulder under stadium floodlights.',
    author: BURNER,
    predictions: [
      {
        id: 'seven-way-tie-breaks',
        claim:
          'The 2-1 logjam is gone by week 5 and Tyler is alone at the top of it.',
        verdict: 'wrong',
        resolvedWeek: 5,
        resolution:
          'The logjam grew rather than cleared \u2014 six teams are 3-2 after week 5 '
          + '\u2014 and the man alone at the top is Jay, not Tyler. Wrong in both '
          + 'halves of one sentence.',
      },
      {
        id: 'justin-wins-one',
        claim: 'Justin wins a game in week 4. He is too good to be 0-4.',
        verdict: 'correct',
        resolvedWeek: 4,
        resolution: 'Justin beat James 121.1 to 112.4, decided by a LaPorta touchdown and a Jake Bates extra point.',
      },
      {
        id: 'doug-fiddles-again',
        claim:
          'Doug makes another forty-plus roster moves in a single week before the season ends.',
        verdict: 'wrong',
        resolvedWeek: 13,
        resolution:
          'Doug never got near it again. The 51 moves in week 3 stand as his peak and the season’s, and he finished with 16 acquisitions, third-fewest in the league. I watched a man have one enormous Tuesday and built a personality around it.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. I went three for three on Monday morning and I would like everybody to sit with that for a moment.',
      },
      {
        type: 'paragraph',
        text: 'I said Bree would beat Evan. Bree beat Evan. I said Keshia would take down the league leader. Keshia took down the league leader. I said James would hold on by less than a touchdown, and James held on by four point eight, which is less than a touchdown by one and a bit points.',
      },
      {
        type: 'paragraph',
        text: 'Twenty-four hours of perfect forecasting. A flawless instrument. And in the very same post I had to shoot my own week 1 prediction in the head, because calling James to win meant calling Chenell to lose, and I had spent a fortnight telling all of you that Chenell does not lose in September.',
      },
      { type: 'paragraph', text: 'Chenell lost in September. On the twenty-eighth. With two days left in it.' },
      {
        type: 'paragraph',
        text: 'The science is strong. The scientist is an idiot. Let us proceed.',
      },
      { type: 'heading', text: 'BEARS 27, EAGLES 7 — The Third-Stringer Did This To Four Of You' },
      {
        type: 'paragraph',
        text: 'Caleb Williams was out with a hamstring. Tyson Bagent had been concussed the week before. So Chicago started Case Keenum, aged thirty-eight, third on the depth chart, a man whose presence in a Monday night game is normally a sign that something has gone badly wrong — and Chicago beat the undefeated Philadelphia Eagles 27–10 on the ground and 27–7 on the scoreboard.',
      },
      {
        type: 'paragraph',
        text: 'Jalen Hurts threw a pick in the third that ended the argument. Saquon Barkley started hot and disappeared. Philadelphia never found a rhythm and did not deserve to.',
      },
      {
        type: 'paragraph',
        text: 'In this laboratory, that one football game settled three matchups, decided who spent the night celebrating, and made an absolute mockery of the word “projection”. It is the most consequential ninety minutes this league has had all season and none of you could do a thing about it.',
      },
      { type: 'heading', text: '49ERS 36, CARDINALS 30 — The Best Player In The League Belongs To The Worst Team In It' },
      {
        type: 'paragraph',
        text: 'Brock Purdy went 15 of 27 for 297 and four touchdowns, added 34 yards on the ground, and kept San Francisco undefeated and alone at the top of the NFC West. He scored 39.3 fantasy points, the highest single-player figure anybody in this league has recorded this week.',
      },
      {
        type: 'paragraph',
        text: 'He plays for Justin. Justin is 0-3.',
      },
      {
        type: 'paragraph',
        text: 'I want to be careful here, because Justin is having a genuinely wretched season and a man in a hole should be handed a ladder rather than a shovel. But the arithmetic is the arithmetic: Substation Superstars started the best player in the competition and lost by 72.6.',
      },
      { type: 'heading', text: 'COMMANDERS 33, SEAHAWKS 31 — Sam Darnold Threw For 379 From Tyler’s Bench' },
      {
        type: 'paragraph',
        text: 'Three weeks ago I wrote up the cruellest line on the page: Tyler started Sam Darnold in the superflex, Darnold lasted five snaps before a hip injury ended his afternoon, and Tyler received half a point and lost by 12.7.',
      },
      {
        type: 'paragraph',
        text: 'On Sunday, Sam Darnold completed 31 of 45 for 379 yards and threw four scores.',
      },
      { type: 'paragraph', text: 'Tyler had him on the bench.' },
      {
        type: 'paragraph',
        text: 'Thirty-seven point seven, in street clothes, for the manager who started him on the one afternoon he got hurt in the first quarter. There is a word for a relationship with that shape and it is not a word I am allowed to use in a family newsletter.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'Bookkeeping, then the interesting part.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Tyler’s Talented Team', topScore: 178.8, bottom: 'Substation Superstars', bottomScore: 106.2 },
          { top: 'Nix Pix a Puka Six', topScore: 143.3, bottom: 'PKM Playmakers', bottomScore: 92.3 },
          { top: 'Dad Bod', topScore: 136.5, bottom: 'Nobody Knows', bottomScore: 101.7 },
          { top: 'All Bark, All Bite', topScore: 127.2, bottom: 'Mr. Anderson', bottomScore: 105.5 },
          { top: 'Bree’s Badass Boys', topScore: 125.4, bottom: 'Burrow My Burden', bottomScore: 115.1 },
          { top: 'Soft Tissue Issues', topScore: 121.8, bottom: 'Da Reigning Champ', bottomScore: 117.0 },
        ],
      },
      { type: 'heading', text: 'Bree Won A Game She Was Losing By Sixty-Four Points' },
      {
        type: 'paragraph',
        text: 'At some point on Sunday afternoon, Bree’s Badass Boys trailed Burrow My Burden by 64.7 points. Sixty-four point seven. That is not a deficit you come back from, that is a deficit you concede and go outside and look at a tree.',
      },
      { type: 'paragraph', text: 'Final: 125.4 to 115.1.' },
      {
        type: 'paragraph',
        text: 'That is the largest comeback in the short history of this league by a distance — Chenell’s 46.7 in week 1 was the record and is now a footnote — and Bree gets Sweatin’ It Out for it, which is the most euphemistic award name in the entire library.',
      },
      {
        type: 'paragraph',
        text: 'Now the part that makes it art. Bree spent this week claiming Case Keenum off the waiver wire. Case Keenum then went out and put up 28.5, the highest score by any player in the Monday night game, more than double what Jalen Hurts managed.',
      },
      { type: 'paragraph', text: 'Bree started Jalen Hurts. Case Keenum watched from the bench.' },
      {
        type: 'paragraph',
        text: 'She won anyway. She won a game she was sixty-four points down in, having correctly identified the single best play available on the wire and then declined to use it, which means the engine gave her The Waiver Wire Wizard for a decision she actively reversed. Bree, you are 2-1 and you are playing this game with your eyes closed and somehow it is working.',
      },
      { type: 'heading', text: 'Jesse Needed Twenty-Nine Points From A Defense And Received Nothing' },
      {
        type: 'paragraph',
        text: 'On Monday morning I laid out what Mr. Anderson required: the Philadelphia defense to have the game of its life, roughly twenty-nine points’ worth, while Saquon Barkley did nothing. Three takeaways. Ideally two of them returned. A performance people in that city would still be describing in thirty years.',
      },
      { type: 'paragraph', text: 'The Eagles defense scored zero point zero.' },
      {
        type: 'paragraph',
        text: 'Not a low number. Zero. The unit conceded twenty-seven points to a third-string quarterback and finished the evening with precisely nothing to show for it, which is a fantasy outcome so complete that I had to check the row twice to be sure it was not a null.',
      },
      {
        type: 'paragraph',
        text: 'Keshia wins 127.2 to 105.5. The team that had not won a game all season beat the team that led the league in points, and did it with Matthew Stafford throwing for 26.9 and Jordan Love adding 23.5 on a night when the man she was playing could not get double figures out of an entire professional football defense.',
      },
      {
        type: 'paragraph',
        text: 'Jesse is now 2-1. He is still second in this league for points scored. He has now lost to the manager with the fewest wins in it, and his last two weeks have featured a quarterback he picked up and benched, and a defense that posted a zero. The roster remains the most dangerous in the building. The man operating it continues to be its most interesting variable.',
      },
      { type: 'heading', text: 'James Won By Less Than The Touchdown His Own Quarterback Refused To Score' },
      {
        type: 'paragraph',
        text: 'Soft Tissue Issues beat Da Reigning Champ 121.8 to 117.0. A margin of 4.8, the closest game of the week, The Photo Finish, The Cat Burglar and The Mastermind all landing on the same manager in the same afternoon.',
      },
      {
        type: 'paragraph',
        text: 'And hanging over all of it: on Sunday, with Jacksonville up 28–6 and eight minutes left, Trevor Lawrence reached the one-yard line and took a knee rather than score. Bhayshul Tuten walked it in on the very next play. Lawrence is James’s quarterback. Tuten is in Tyler’s flex.',
      },
      {
        type: 'paragraph',
        text: 'A rushing touchdown is six points. James won by 4.8.',
      },
      {
        type: 'paragraph',
        text: 'Read that twice. The margin of victory was smaller than the points his own quarterback declined to take. Had Lawrence been a slightly worse sportsman, James wins comfortably. Had Chenell found one more catch anywhere on her roster, a man being gracious in a game that was already over would have cost James the week and handed Chenell a result she had no other route to.',
      },
      {
        type: 'paragraph',
        text: 'Chenell takes The Bad Beat — 117.0 and a loss — and it is the purest one this award has ever been given. She was not outplayed. She was out-sportsmanshipped, by a quarterback on somebody else’s team, in a game she had no stake in whatsoever.',
      },
      { type: 'heading', text: 'Doug Made Forty-Nine Roster Moves And Lost By Thirty-Five' },
      {
        type: 'paragraph',
        text: 'Forty-nine. I have checked this number four times and it has not moved.',
      },
      {
        type: 'paragraph',
        text: 'Forty-four of them were lineup changes. Doug spent week 3 opening the app, moving a player, closing the app, and then doing that forty-three more times. Nobody else in this league broke fifteen. Tyler made three. Justin made one.',
      },
      {
        type: 'paragraph',
        text: 'Nobody Knows scored 101.7, lost to Jay by 34.8, took The Galaxy Brain, and fell three places down the table. He also won The Socialist — 16.3 between his best starter and his worst, the flattest lineup in the league — which is the engine’s way of observing that all forty-four of those moves produced a roster of perfectly interchangeable men.',
      },
      {
        type: 'paragraph',
        text: 'Justin Jefferson went for 4.2. Malik Nabers went for 5.1. Marcus Mariota put 26.4 on the bench. Doug, I say this with real affection: the app is not the problem.',
      },
      { type: 'heading', text: 'The Rest Of The Petri Dish' },
      {
        type: 'paragraph',
        text: 'Tyler put 178.8 on Justin, the highest score of the week, with seven starters beating their projection and Bijan Robinson clearing his by 17.0. He is now top of the league for points scored and he did it with 37.7 sitting on his bench. Colin beat Mike 143.3 to 92.3 behind Tyler Shough’s 32.8 and Bo Nix’s 29.1, which is two quarterbacks nobody drafted in the first eight rounds doing more than most people’s first-rounders.',
      },
      {
        type: 'paragraph',
        text: 'Jay beat Doug with Jahmyr Gibbs going for 37.9 — twenty-eight percent of the whole score, The One Man Army — and finished 0.3 from his projection, which is The Control Group and the least eventful good afternoon anybody has had this year. Evan lost despite Jaxon Smith-Njigba’s 30.4, which is the second week running that receiver has been the best thing on his roster, and the second week running it has counted for nothing.',
      },
      {
        type: 'paragraph',
        text: 'And Mike posted 92.3, the lowest in the league, with Drake Maye managing 5.8 against a 22.6 projection. Two Dumpster Fires in three weeks. I said last week that the 55.4 was a floor and not a trend, and I would like the record to show that 92.3 is a thirty-seven point improvement and I am counting it.',
      },
      { type: 'heading', text: 'THE FINDINGS' },
      {
        type: 'paragraph',
        text: 'Seven of you are 2-1. Tyler, Jesse, Chenell, Jay, Bree, James and Colin, separated by nothing except points scored, with four more at 1-2 and Justin alone at the bottom holding the best individual performance of the week. Three weeks of data and the table has told us almost nothing, which is either beautiful parity or twelve people being equally mediocre at the same rate. I have not decided.',
      },
      {
        type: 'paragraph',
        text: 'The ledger, then. Chenell does not lose in September: wrong, dead, killed by my own Monday prediction, and I take the loss standing up. Bree posts a top-three score and wins one: half right — she won, but 125.4 was fifth, and half marks are the most humiliating grade available. Tyler’s 153.3 as the season’s highest losing score: still standing, with Chenell’s 117.0 the closest anybody came. Jesse’s roster and Mike’s floor: both still alive.',
      },
      {
        type: 'paragraph',
        text: 'Three new ones, delivered with the swagger of a man who just went three for three and is choosing not to mention the fourth.',
      },
      {
        type: 'paragraph',
        text: 'The logjam breaks by week 5 and Tyler is alone at the top of it. Justin wins in week 4, because a team that starts the best player in the league and goes 0-3 is not a bad team, it is a haunted one. And Doug makes another forty-plus move week before this season is out, because that is not a strategy, that is a compulsion, and compulsions do not respond to losing.',
      },
      { type: 'paragraph', text: 'Week four begins Thursday. Play Case Keenum.' },
    ],
  },
  {
    slug: 'week-3-everything-you-have-left-is-in-chicago',
    series: 'miracles',
    week: 3,
    title: 'Everything Any Of You Has Left Is In Chicago',
    summary:
      'Three matchups are still alive, both undefeated teams are losing, and every single unplayed player in this entire league is in one football game at Soldier Field. Evan is ahead by 3.3 and has nothing left but hope.',
    publishedAt: '2026-09-28',
    published: true,
    coverImage: '/recaps/week-3-miracles.jpg',
    coverAlt:
      'A lone football player kneeling in silhouette on the sideline under stadium floodlights.',
    author: BURNER,
    // Recorded after the fact. These three calls were made in the prose of this
    // post and never entered in the ledger, which is exactly the failure the
    // ledger exists to prevent — a prediction nobody can collect on is just a
    // sentence. All three landed.
    predictions: [
      {
        id: 'bree-beats-evan',
        claim: 'Bree wins. Jalen Hurts is not going to score three points.',
        verdict: 'correct',
        resolvedWeek: 3,
        resolution: 'Hurts scored 13.6. Bree won 125.4 to 115.1.',
      },
      {
        id: 'keshia-upsets-jesse',
        claim: 'Keshia wins, and the league leader takes his first loss to the team with no wins.',
        verdict: 'correct',
        resolvedWeek: 3,
        resolution:
          'Keshia won 127.2 to 105.5. Jesse\u2019s Eagles defense, the whole of '
          + 'his remaining inventory, scored 0.0.',
      },
      {
        id: 'james-holds-narrowly',
        claim: 'James holds on, narrowly, by less than a touchdown, which means Chenell loses.',
        verdict: 'correct',
        resolvedWeek: 3,
        resolution:
          'James won by 4.8 \u2014 less than a touchdown, and less than the '
          + 'touchdown his own quarterback declined to score on Sunday.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. It is Monday morning and I have been standing in front of the board since roughly four.',
      },
      {
        type: 'paragraph',
        text: 'Here is the finding, and it is a real one. Both undefeated teams in this league are losing.',
      },
      {
        type: 'paragraph',
        text: 'Jesse is 2-0 and trailing. Chenell is 2-0 and trailing. Between them they have the two best records and the two best point totals in the building, and tonight they are both being held under water by teams that have no business doing it — one of them by a manager who has not won a game all year.',
      },
      { type: 'paragraph', text: 'Three matchups are still alive. Everything that decides them happens tonight at Soldier Field, Eagles at Bears, 8:15. Six of you have a player in that game. Two of you have a season in it.' },
      { type: 'heading', text: 'THE BOARD, AS OF THIS MORNING' },
      {
        type: 'paragraph',
        text: 'Nothing below is final. Read every number as a thing that is still happening.',
      },
      {
        type: 'scoreboard',
        live: true,
        rows: [
          { top: 'Tyler’s Talented Team', topScore: 169.0, bottom: 'Substation Superstars', bottomScore: 106.2, note: 'Tyler still has D’Andre Swift' },
          { top: 'Dad Bod', topScore: 136.5, bottom: 'Nobody Knows', bottomScore: 101.7, note: 'over — nobody left' },
          { top: 'Nix Pix a Puka Six', topScore: 143.3, bottom: 'PKM Playmakers', bottomScore: 92.3, note: 'over — nobody left' },
          { top: 'All Bark, All Bite', topScore: 118.7, bottom: 'Mr. Anderson', bottomScore: 105.5, note: 'Saquon Barkley vs one defense' },
          { top: 'Burrow My Burden', topScore: 115.1, bottom: 'Bree’s Badass Boys', bottomScore: 111.8, note: 'Evan has nobody. Bree has Jalen Hurts.' },
          { top: 'Soft Tissue Issues', topScore: 112.5, bottom: 'Da Reigning Champ', bottomScore: 107.5, note: 'three players still on the field' },
        ],
      },
      { type: 'heading', text: 'THE MIRACLE: Evan Needs Jalen Hurts To Be Held Under 3.3 Points' },
      {
        type: 'paragraph',
        text: 'Burrow My Burden leads Bree’s Badass Boys by 3.3 points. Evan’s roster is finished. Every man he owns has played, showered, and gone home. He cannot score another point this week if he sets fire to the building.',
      },
      {
        type: 'paragraph',
        text: 'Bree has Jalen Hurts.',
      },
      {
        type: 'paragraph',
        text: 'Hurts is projected for 23.6. He has thrown five touchdowns in two games. Bree needs 3.4 of those 23.6 to win the matchup, which is to say she needs Jalen Hurts to complete roughly one pass to a man who is running forwards.',
      },
      {
        type: 'paragraph',
        text: 'So let us be precise about what Evan is praying for tonight, because it deserves to be said out loud. He needs a healthy starting quarterback, on a 2-0 team, in prime time, to finish an entire football game with under three and a half fantasy points. That is not a bad game. That is a filing error. That is the quarterback getting on the wrong bus.',
      },
      {
        type: 'paragraph',
        text: 'Evan, I want you to know that the laboratory is with you. The laboratory is also aware of the odds, and the laboratory has seen you check ESPN four times since you read this sentence.',
      },
      { type: 'heading', text: 'THE UPSET: The Winless Team Is Beating The Best Team In The League' },
      {
        type: 'paragraph',
        text: 'Keshia is 0-2. Keshia has the fourth-most points in this league and absolutely nothing to show for it, which I described a fortnight ago as the most unfair record in the building and have not been given any reason to revise.',
      },
      { type: 'paragraph', text: 'Keshia leads Mr. Anderson by 13.2.' },
      {
        type: 'paragraph',
        text: 'Jesse is 2-0. Jesse has scored 337.8 points, more than anybody. Jesse is the man I called the most dangerous roster in the league and its second-most dangerous manager, a description that has aged like a fine wine and is about to be poured over his head.',
      },
      {
        type: 'paragraph',
        text: 'Because here is what Jesse has left: the Philadelphia Eagles defense. That is the entire remaining inventory. One defense, projected for 9.8.',
      },
      {
        type: 'paragraph',
        text: 'And here is what Keshia has left: Saquon Barkley, projected 16.1, who rushed for over a thousand yards last season and who was a full participant on Friday and said he was good to go.',
      },
      {
        type: 'paragraph',
        text: 'Read those two sentences again and appreciate the shape of the thing. Jesse’s only surviving asset plays for the same team as Keshia’s. He needs the Eagles to be magnificent and the Eagles’ best offensive player to be invisible. He needs Philadelphia to win the game entirely with takeaways, ideally three of them, ideally returned for scores, while Saquon Barkley gains somewhere between four and nine yards over sixty minutes.',
      },
      {
        type: 'paragraph',
        text: 'Run the arithmetic and it is worse than it sounds. If Barkley simply hits his projection, Jesse needs roughly twenty-nine points from a defense. Twenty-nine. That is not a good night for a defense, that is a defense having the night people still talk about in that city thirty years later.',
      },
      {
        type: 'paragraph',
        text: 'The Bears, for their part, lead the NFL in rushing at 212.5 yards a game and are starting a third-string quarterback, Caleb Williams being out with a hamstring. Philadelphia has given up more than 120 on the ground in each of its first two games. I am not saying that is good news for Jesse. I am saying that if Chicago runs it forty times, nothing good happens for anybody holding an Eagles defense.',
      },
      { type: 'heading', text: 'THE KNIFE EDGE: James Is Five Points Up With Two Men Standing' },
      {
        type: 'paragraph',
        text: 'Soft Tissue Issues leads Da Reigning Champ 112.5 to 107.5, and this is the only matchup tonight where both managers still have a pulse and a player.',
      },
      {
        type: 'paragraph',
        text: 'Chenell has DeVonta Smith, projected 12.7, who caught ten balls for a hundred and seventeen yards and a touchdown eight days ago. That is one asset and it is a very good one.',
      },
      {
        type: 'paragraph',
        text: 'James has two: Dontayvion Wicks and Colston Loveland. Sixteen points of projection between them — a fourth receiver and a rookie tight end — and one of those two is a Chicago Bear on a night Chicago is starting its third quarterback of the season.',
      },
      {
        type: 'paragraph',
        text: 'So Chenell is holding the best receiver on the field, and James is holding two men who are on the field. Sixteen against twelve point seven, with a five-point head start. That is a lead measured in a single busted coverage.',
      },
      {
        type: 'paragraph',
        text: 'And now the part that is going to hurt, because it has already happened and nobody can do anything about it.',
      },
      {
        type: 'paragraph',
        text: 'On Sunday, with Jacksonville leading New England 28-6 and eight minutes left, Trevor Lawrence reached the one-yard line and took a knee. Declined the touchdown. New England called a timeout, and on the very next play Bhayshul Tuten walked in and scored it instead.',
      },
      {
        type: 'paragraph',
        text: 'Trevor Lawrence is James\u2019s quarterback. Bhayshul Tuten is in Tyler\u2019s flex.',
      },
      {
        type: 'paragraph',
        text: 'That is not a bad beat. That is a wire transfer. Six points lifted out of one manager\u2019s account and deposited into another\u2019s by a professional athlete demonstrating good sportsmanship, which is the most expensive thing anybody can do to you in this hobby. Asked about it afterwards, Lawrence said he probably should have just scored, and then joked that he was trying to support the Bhayshul Tuten fantasy people.',
      },
      {
        type: 'paragraph',
        text: 'He was. Tyler is up 62.8 and did not need a single one of those points. James is up 5.0 and needs all of them. If this matchup ends inside a touchdown tonight, the difference will be a man being gracious in a game that was already over, and I want that entered into the record before we find out.',
      },
      {
        type: 'paragraph',
        text: 'James, in fairness, is the man who ran a mathematically perfect lineup in week 2 and won The Mastermind for it. He does not guess. He also does not control who is throwing to Colston Loveland tonight, and of those two facts only one of them is going to matter.',
      },
      { type: 'heading', text: 'THE FORMALITIES' },
      {
        type: 'paragraph',
        text: 'Jay has beaten Doug 136.5 to 101.7 and both rosters are empty, so that one is over in everything but the database. Colin has put 143.3 on Mike and won by 51.1, which is Colin’s second demolition in three weeks and a genuinely confusing development for a man who spent all of September benching Stefon Diggs.',
      },
      {
        type: 'paragraph',
        text: 'And Tyler leads Justin 169.0 to 106.2 with D’Andre Swift still to play. Justin is 0-2 going on 0-3 and has now been beaten by 69.5, then 12.9, now this. Tyler does not need Swift. Tyler is going to get Swift anyway. There is no mercy rule in this laboratory and I have checked twice.',
      },
      { type: 'heading', text: 'WHAT I THINK HAPPENS' },
      {
        type: 'paragraph',
        text: 'With the confidence of a man who will be held to this in roughly thirty hours:',
      },
      {
        type: 'paragraph',
        text: 'Bree wins. Jalen Hurts is not going to score three points, and Evan is going to spend the evening watching a football game he has no rooting interest in except catastrophe. It is the cruellest position on the board and it is also, I am sorry to say, the funniest.',
      },
      {
        type: 'paragraph',
        text: 'Keshia wins, and the league leader takes his first loss to the team with no wins, which is the single best thing that could happen to this season for reasons that are entirely selfish on my part.',
      },
      {
        type: 'paragraph',
        text: 'And James holds on, narrowly, by less than a touchdown, which means Chenell loses. That matters to me personally: I went on the record in week 1 saying Chenell does not lose in September, it has survived two weeks, and I am now calling against my own prediction with four days of September left. Do with that what you like.',
      },
      { type: 'paragraph', text: 'Kickoff is 8:15. Six of you cannot look away. Three of you should probably eat something first.' },
    ],
  },
  {
    slug: 'week-2-the-bill-arrives',
    week: 2,
    title: 'Everybody Found The Right Guy. Half Of You Sat Him.',
    summary:
      'Josh Allen threw for five. Drew Lock threw for three and one of you benched him. Bree made thirteen roster moves and lost by twenty-two. Week 2 was the league discovering that knowing the answer and writing it down are separate skills.',
    publishedAt: '2026-09-22',
    published: true,
    coverImage: '/recaps/week-2.jpg',
    coverAlt:
      'A receiver silhouetted mid-air against stadium floodlights, reaching for a deep ball.',
    author: BURNER,
    predictions: [
      {
        id: 'bree-bounces-back',
        claim:
          'Bree posts a top-three score again before October and finally wins one of these.',
        verdict: 'partial',
        resolvedWeek: 3,
        resolution:
          'She won, coming back from 64.7 down to beat Evan. But 125.4 was the '
          + 'fifth-best score of the week, not top three. Half marks, which is '
          + 'the most humiliating grade available.',
      },
      {
        id: 'mike-not-last',
        claim: 'Mike does not finish the season in last place. The 55.4 is the floor, not the trend.',
        verdict: 'correct',
        resolvedWeek: 11,
        resolution:
          'Mike is 6-5 with two weeks left. Doug can reach five wins at most and Justin '
          + 'four, so nobody can finish below him. Collected nine weeks late, with enthusiasm.',
      },
      {
        id: 'jesse-bench-again',
        claim:
          'Jesse leaves another twenty-plus on the bench before week 5, and wins that week anyway.',
        verdict: 'wrong',
        resolvedWeek: 4,
        resolution: 'Jesse lost in week 3 and again in week 4, by 50.5 to Bree. The window closed without a win.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. The bill has arrived.',
      },
      {
        type: 'paragraph',
        text: 'Last Tuesday I stood in this laboratory and told you the problem with this league was that nobody could operate a lineup. One of you benched a quarterback who went for thirty-eight. Another found the best free agent on the wire, spent the claim, and then admired him through glass.',
      },
      {
        type: 'paragraph',
        text: 'This week the sample doubled and the finding held.',
      },
      {
        type: 'paragraph',
        text: 'A manager claimed Drew Lock off the wire on Saturday and left him on the bench on Sunday, where he threw three touchdowns. Another benched Kirk Cousins, the single most surprising quarterback in professional football right now, and lost by twenty-two while doing it. A third benched Stefon Diggs for the second consecutive week, which at this point is not an oversight, it is a policy.',
      },
      { type: 'paragraph', text: 'Twelve subjects. Two weeks. One recurring pathology.' },
      { type: 'paragraph', text: 'I have never been happier.' },
      { type: 'heading', text: 'BILLS 41, LIONS 31 — The Two Best Teams In This League Were In One Game' },
      {
        type: 'paragraph',
        text: 'Josh Allen threw for 248 and three scores and ran in two more — five touchdowns, no interceptions, nine on the season through two games, and an MVP conversation that is starting to sound less like a conversation and more like a formality. Buffalo won 41–31 in their new building.',
      },
      {
        type: 'paragraph',
        text: 'Jesse started Josh Allen and collected 46.8, the best single-player number anybody in this league has produced all year.',
      },
      {
        type: 'paragraph',
        text: 'And on the other sideline: Jared Goff for 37.8 and Amon-Ra St. Brown for 30.7, both Tyler’s, both losing the actual football game and winning the fantasy one. Sixty-eight and a half points out of a single Detroit loss.',
      },
      {
        type: 'paragraph',
        text: 'One football game produced the highest individual score of the week and the two biggest pieces of the highest team score of the week, for two different managers, on opposite sides of the ball. That is not a coincidence you can plan for. That is just the schedule occasionally deciding to be interesting.',
      },
      { type: 'heading', text: 'SEAHAWKS 31, CARDINALS 7 — The 82-Yard Indictment' },
      {
        type: 'paragraph',
        text: 'Sam Darnold sat this one out with a glute injury, so Drew Lock made his first Seattle start since 2023 and proceeded to throw three touchdowns to Jaxon Smith-Njigba, including an 82-yard bomb that was the longest catch of Smith-Njigba’s career. Seattle 31, Arizona 7, and it was never that close.',
      },
      {
        type: 'paragraph',
        text: 'Evan started Jaxon Smith-Njigba and banked 38.0 against a 15.2 projection, which won him Fantasy Nostradamus and, by 11.3 points, his football game.',
      },
      {
        type: 'paragraph',
        text: 'Jesse claimed Drew Lock off the wire this week. Jesse then started somebody else.',
      },
      {
        type: 'paragraph',
        text: 'Twenty-seven point four, from the bench, from a quarterback this manager had identified, targeted and acquired seventy-two hours earlier. The engine gave Jesse The Waiver Wire Wizard and The Understudy for the same player in the same week, which I believe is a first, and which is the single most Lab Rats sentence I have ever had the privilege of typing.',
      },
      {
        type: 'paragraph',
        text: 'One manager caught the ball. The other one benched the man throwing it. They were watching the same broadcast.',
      },
      { type: 'heading', text: 'COWBOYS OVER COMMANDERS — Dak Passes Romo' },
      {
        type: 'paragraph',
        text: 'Four touchdown passes, and with them Dak Prescott moved past Tony Romo for the most passing touchdowns in Dallas history — 248 and counting. Dallas looked like the version of itself that shows up in September and gets everybody excited.',
      },
      {
        type: 'paragraph',
        text: 'Chenell had Dak in the superflex for 37.8. Jay had CeeDee Lamb for 31.3. Both won. Both are currently pretending that was research.',
      },
      { type: 'heading', text: 'RAMS 28, GIANTS 6 — Four Managers, One Monday Night' },
      {
        type: 'paragraph',
        text: 'Matthew Stafford went for 36.0 and Davante Adams for 35.5 as the Rams bounced back on Monday night. Keshia owned the quarterback. Bree owned the receiver. Neither of them won their matchup, which is its own kind of achievement.',
      },
      {
        type: 'paragraph',
        text: 'On the New York side: Jaxson Dart took a hit to his left knee on the opening drive and did not return — initial exams point to a sprained MCL — and Malik Nabers left in the first quarter with a shoulder problem, returned, and finished with one catch for one yard. Owing to an unresolved matter involving a clinic in Nicaragua, I am not at liberty to share an opinion on either of them.',
      },
      {
        type: 'paragraph',
        text: 'The fantasy arithmetic, however, is brutal and belongs to us. Mike started Dart in the superflex and received 0.8. Doug started Nabers in the flex and received 0.6. Neither of those was a bad call on Sunday morning and neither manager is getting roasted for it here.',
      },
      {
        type: 'paragraph',
        text: 'What happened to the rest of their lineups is an entirely different conversation.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'Bookkeeping. Six results, then the autopsies.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Tyler’s Talented Team', topScore: 166.8, bottom: 'Bree’s Badass Boys', bottomScore: 144.4 },
          { top: 'Mr. Anderson', topScore: 140.3, bottom: 'Nix Pix a Puka Six', bottomScore: 81.4 },
          { top: 'Da Reigning Champ', topScore: 135.8, bottom: 'Substation Superstars', bottomScore: 122.9 },
          { top: 'Burrow My Burden', topScore: 133.0, bottom: 'All Bark, All Bite', bottomScore: 121.7 },
          { top: 'Dad Bod', topScore: 132.3, bottom: 'PKM Playmakers', bottomScore: 55.4 },
          { top: 'Soft Tissue Issues', topScore: 121.2, bottom: 'Nobody Knows', bottomScore: 103.1 },
        ],
      },
      { type: 'heading', text: 'Bree Made Thirteen Roster Moves And Benched The Best Story In Football' },
      {
        type: 'paragraph',
        text: 'Thirteen. Thirteen roster moves in one week. Waivers, free agents, a trip to injured reserve — Bree spent the week with both hands in the machine, and the engine handed over The Galaxy Brain for it.',
      },
      {
        type: 'paragraph',
        text: 'Here is the thing that makes it hurt. Bree scored 144.4. That is the second-best total in the entire league this week and it beat five of the six winning scores. In almost any other matchup that is a comfortable afternoon with time to spare.',
      },
      {
        type: 'paragraph',
        text: 'Bree drew Tyler’s 166.8 and lost by 22.4. The Bad Beat, two weeks running, to two different managers, for the same crime of scoring plenty on the wrong Sunday.',
      },
      {
        type: 'paragraph',
        text: 'And sitting on that bench the entire time: Kirk Cousins, 27.2 points, the thirty-eight-year-old who has quietly become the most improbable story of the NFL season and dragged Las Vegas to 2-0 for the first time since 2021. Bree touched that roster thirteen times in a week and not one of those touches was the one that mattered.',
      },
      { type: 'paragraph', text: 'Fewer moves. Better moves.' },
      { type: 'heading', text: 'Tyler Read Last Week’s Report And Did Something About It' },
      {
        type: 'paragraph',
        text: 'I want to give credit where it is genuinely due, because it happens rarely enough that it should be an event.',
      },
      {
        type: 'paragraph',
        text: 'Last Sunday Tyler benched Bryce Young and watched him throw for 361 and four scores from a folding chair, in a week Tyler lost by 12.7 while posting the second-highest total in the league. It was the cruelest result on the page.',
      },
      {
        type: 'paragraph',
        text: 'This week Tyler started Bryce Young. Thirty point one. Add Goff’s 37.8 and St. Brown’s 30.7 and you get 166.8 — the highest score of the week, five starters over projection, Slay Girl Slay, and a jump from seventh to third.',
      },
      {
        type: 'paragraph',
        text: 'The subject adjusted the variable and the outcome changed. That is the entire scientific method, executed by a man who a week ago I was fairly sure had never met it.',
      },
      { type: 'heading', text: 'Colin Has Now Benched Stefon Diggs Twice' },
      {
        type: 'paragraph',
        text: 'In week 1, Colin identified Stefon Diggs as the best available free agent, spent the claim, cut a player to make room, and then declined to start him. I closed that recap by asking somebody to stand over Colin until the assignment was handed in.',
      },
      { type: 'paragraph', text: 'Nobody did.' },
      {
        type: 'paragraph',
        text: 'Diggs went for 19.2 this week against an 8.1 projection. From the bench. Again. Colin scored 81.4 and lost by 58.9 — the third-lowest total anybody has posted this season. The 19.2 was sitting in reserve the entire time, in a Washington uniform, available to anybody willing to click on it.',
      },
      {
        type: 'paragraph',
        text: 'Colin, I am begging you. The button is right there. It is a different color from the other buttons.',
      },
      { type: 'heading', text: 'PKM Playmakers Scored 55.4 And Won An Award For Consistency' },
      {
        type: 'paragraph',
        text: 'Fifty-five point four. It is the lowest score in the short history of this league by more than twenty-five points and I want to handle it carefully, because a chunk of it walked off with a knee injury on the opening drive of Monday night.',
      },
      {
        type: 'paragraph',
        text: 'But the rest of it is a marvel. Mike’s highest-scoring starter was Trey McBride at 14.1. His quarterback managed 9.0 against a 21.9 projection. His kicker managed 2.0. His defense managed minus one.',
      },
      {
        type: 'paragraph',
        text: 'And because The Socialist measures how EVENLY a lineup scores rather than how well, Mike won it. Just 15.1 points separated his best starter from his worst. Perfect distribution. Total equality. Every single player contributing exactly the same amount of nothing.',
      },
      {
        type: 'paragraph',
        text: 'It is the funniest award this engine has ever produced and I am deeply sorry it landed here. Mike went 1-0 in week 1 on the back of one rookie quarterback and 1-1 in week 2 on the back of the same rookie quarterback’s knee. That is not a management problem. That is a concentration problem, and it is fixable.',
      },
      { type: 'heading', text: 'The Champ Did It Again And I Am Getting Suspicious' },
      {
        type: 'paragraph',
        text: 'At some point during the Sunday early games, Chenell was trailing Justin by 35.8 points. Final: 135.8 to 122.9.',
      },
      {
        type: 'paragraph',
        text: 'That is Sweatin’ It Out in back-to-back weeks. Two Sundays, two enormous deficits, two wins. Chenell is 2-0, has never once led a football game at a moment when it would have been comfortable, and is sitting second in the league with the reigning champion’s crown still on.',
      },
      {
        type: 'paragraph',
        text: 'I have stopped believing this is luck. I do not yet have a mechanism. Give me until October.',
      },
      { type: 'heading', text: 'The Rest Of The Petri Dish' },
      {
        type: 'paragraph',
        text: 'James ran a mathematically perfect lineup — 121.2 actual, 121.2 optimal, not one point misplaced anywhere on the roster — and took The Mastermind for it. He also took The Cat Burglar, because Patrick Mahomes went for 35.0 in a wild overtime win over Indianapolis and the other nine slots mostly watched. A week after losing by 2.6 to the stingiest win of the round, James went out and produced one himself. It is not pretty. It is 1-1.',
      },
      {
        type: 'paragraph',
        text: 'Evan won the closest game of the week by 11.3 with a Patriots defense that put up 23.0 — New England was one of five defenses on Sunday to hold an opponent without a touchdown — and a receiver who beat his projection by 22.8. Genuinely the best-managed week anybody had.',
      },
      {
        type: 'paragraph',
        text: 'Keshia got 36.0 out of Matthew Stafford, which is worth pausing on: last Sunday Stafford was her weakest starter at 5.1, the number that won her The Socialist. Same player, same manager, thirty-one points of difference. She lost anyway and is 0-2, which is the most unfair record in the league right now.',
      },
      {
        type: 'paragraph',
        text: 'Doug dropped his first game of the season, scoring 103.1 — his lowest of the year — in a week where 103.1 was never going to be enough. Free Fallin’ stays unclaimed for a second week, for a reason I find genuinely annoying: the laboratory cannot yet compare this week’s table to last week’s on the same terms, so the instrument is withheld rather than guessed at. Doug gets a reprieve he did nothing to earn.',
      },
      {
        type: 'paragraph',
        text: 'Justin finished 0.8 away from his projection — The Control Group, near-perfect forecasting, absolutely nothing to talk about — and lost. Jonathan Taylor went for 27.2 and Brock Purdy for 32.5 and he is still 0-2. Meanwhile Jay put 132.3 on Mike and won by 76.8, the largest margin this league has ever recorded, and I am contractually obliged to mention that a 76.8-point victory and a 12.9-point victory are worth exactly the same in the table.',
      },
      { type: 'heading', text: 'THE FINDINGS' },
      {
        type: 'paragraph',
        text: 'Two weeks. Twenty-four matchups of data. One clear result: this league can find talent and cannot deploy it. Between them, the managers of the Lab Rats left Drew Lock, Kirk Cousins and Stefon Diggs on their benches for a combined 73.8 points. Two of the three lost. The third was Jesse, who won by 58.9 and therefore will not learn a thing.',
      },
      { type: 'paragraph', text: 'Now, the ledger. I made three calls last week and I am settling none of them, because all three are still standing.' },
      {
        type: 'paragraph',
        text: 'Chenell does not lose in September — still alive, 2-0, and now genuinely frightening. Tyler’s 153.3 as the season’s highest losing score — still alive, and Bree took a 144.4 run at it on Sunday and came up short. And Jesse: most dangerous roster in the league, second-most dangerous manager of it. He leads the league in points, he is 2-0, and he benched a man who threw three touchdowns. I would like that one engraved.',
      },
      {
        type: 'paragraph',
        text: 'Three new calls, delivered with the total confidence of a man who has been wrong about nothing yet because nothing has resolved.',
      },
      {
        type: 'paragraph',
        text: 'Bree posts another top-three score before October and finally wins one. Mike does not finish last — the 55.4 is a floor, not a trend. And Jesse leaves another twenty-plus on his bench before week 5, and wins that week anyway, because that is who he is.',
      },
      {
        type: 'paragraph',
        text: 'Check your lineups. Play Stefon Diggs. Week three begins Thursday.',
      },
    ],
  },
  {
    slug: 'week-1-the-scoring-record-fell',
    week: 1,
    title: 'The Scoring Record Fell. So Did Most Of You.',
    summary:
      'The NFL played its highest-scoring opening Sunday in the history of the sport. The Lab Rats answered with a 197 that still got roasted, a 153 that lost, and a manager who found the right receiver on waivers and then refused to play him.',
    publishedAt: '2026-09-15',
    published: true,
    coverImage: '/recaps/week-1.jpg',
    coverAlt:
      'A lone football player silhouetted against stadium floodlights in heavy rain.',
    author: BURNER,
    predictions: [
      {
        id: 'chenell-september',
        claim: 'Chenell does not lose in September.',
        verdict: 'wrong',
        resolvedWeek: 3,
        resolution:
          'Chenell lost to James by 4.8 on 28 September, with two days of the '
          + 'month left. Killed by my own Monday prediction that James would '
          + 'hold on, which means I called the death of this one and was right '
          + 'about that too.',
      },
      {
        id: 'jesse-roster',
        claim:
          'Jesse has the most dangerous roster in the league and is its second-most dangerous manager.',
        verdict: 'partial',
        resolvedWeek: 13,
        resolution:
          'Jesse finished third at 8-5 with five straight wins in the middle of it, so the roster was real. The rest of the sentence — most dangerous roster, second-most dangerous manager — was written so that no result could ever collect on it. That is not a prediction, it is a vibe with a number of syllables.',
      },
      {
        id: 'tyler-highest-losing-score',
        claim:
          'Tyler\u2019s 153.3 will finish the season as the highest losing score anybody posts.',
        verdict: 'wrong',
        resolvedWeek: 5,
        resolution:
          'Doug scored 172.8 in week 5 and lost by 18.5, clearing it by 19.5 and '
          + 'taking the all-time record with him.',
      },
    ],
    body: [
      {
        type: 'paragraph',
        text: 'Subjects. Colleagues. Lab rats. I have been awake since Thursday and I have seen things.',
      },
      {
        type: 'paragraph',
        text: 'The National Football League just played the highest-scoring opening Sunday in the recorded history of the sport. Six games cleared sixty combined points. One of them cleared ninety-six. Somewhere in a league office an actuary is face-down on a desk.',
      },
      {
        type: 'paragraph',
        text: 'And on that same afternoon, with the entire sport detonating in every direction at once, one of you scored eighty-one points.',
      },
      { type: 'paragraph', text: 'Eighty-one.' },
      {
        type: 'paragraph',
        text: 'Conditions were perfect. Every variable was screaming in your favor. A trained monkey with a coin clears a hundred and ten.',
      },
      { type: 'paragraph', text: 'God, I love this job.' },
      { type: 'heading', text: 'BEARS 59, PANTHERS 37 — Somebody Left The Gas On' },
      {
        type: 'paragraph',
        text: 'Ninety-six combined points, the highest-scoring Week 1 game the NFL has ever staged, and a defensive coordinator somewhere is currently updating a résumé in a parked car.',
      },
      {
        type: 'paragraph',
        text: 'Caleb Williams threw for 269 and two scores, ran for 65 and two more, and spent four quarters responding to every word ever written about him in the form of a war crime. Bryce Young answered with 361 yards, three passing touchdowns and a rushing one — the best game of his career, and he lost by twenty-two. D’Andre Swift: 124 and three. Kyle Monangai: a hundred more, including a 61-yard sprint the Carolina defense watched the way you would watch a house fire.',
      },
      {
        type: 'paragraph',
        text: 'Four managers in this league had a stake in that game.',
      },
      { type: 'paragraph', text: 'Two of them played it correctly.' },
      {
        type: 'paragraph',
        text: 'Jesse started Caleb Williams and banked 41.3, the largest single-player number in the league. Tyler started D’Andre Swift and banked 31.9. Chenell then watched Monangai post 19.4 from the bench. Jesse watched Chuba Hubbard post 22.2 from the bench. And Tyler — Tyler we are going to handle separately, at length, and without mercy.',
      },
      { type: 'heading', text: 'RAVENS 41, COLTS 23 — Chenell Has Purchased The City Of Baltimore' },
      {
        type: 'paragraph',
        text: 'Derrick Henry went for 144 yards and three touchdowns and moved past Marcus Allen on the all-time list, because at this stage of his career the man is less a running back than a geological event. Lamar Jackson went 17 of 25 for 324 and a score and ran in another one himself. Baltimore put 31 on the board before halftime and was never once inconvenienced.',
      },
      {
        type: 'paragraph',
        text: 'Both of them belong to Chenell.',
      },
      {
        type: 'paragraph',
        text: 'The reigning champion did not draft a fantasy football team. The reigning champion acquired commercial real estate in Maryland and collects rent on it every Sunday. Henry and Jackson combined for 61.8 of a 166.0 — the Baltimore backfield and the man handing it the ball, on one roster, in a game Baltimore led from the opening minutes to the end. Eleven of you drafted players. Chenell drafted a municipality.',
      },
      { type: 'heading', text: 'SEAHAWKS 13, PATRIOTS 10 — Five Snaps' },
      {
        type: 'paragraph',
        text: 'The defending champions opened their title defense, and Sam Darnold’s afternoon lasted five snaps before a hip injury ended it. Drew Lock came in, went 16 of 22 for 187 and a score, and Seattle ground out thirteen unanswered. No timetable on Darnold. The last time I offered a medical opinion there was a settlement, so that is where the reporting ends.',
      },
      {
        type: 'paragraph',
        text: 'The consequence here was immediate. Tyler had Darnold in the superflex at a projected 17.6 — about as ordinary a Sunday-morning call as this format offers.',
      },
      {
        type: 'paragraph',
        text: 'Zero point five points. I ran the sample through the centrifuge three times. It keeps separating into a rounding error and a small quantity of regret.',
      },
      {
        type: 'paragraph',
        text: 'Hold that thought. I will need it in four hundred words, and it is worse than you are expecting.',
      },
      { type: 'heading', text: 'BENGALS 33, BUCCANEERS 27 — Two Catches' },
      {
        type: 'paragraph',
        text: 'Cincinnati won a shootout. Ja’Marr Chase, the best wide receiver currently drawing breath, was targeted four times, caught two, and finished with twelve yards — his quietest afternoon since November of 2023. Tampa Bay bracketed him for sixty minutes and dared anybody else to beat them. Anybody else beat them.',
      },
      { type: 'paragraph', text: 'James started Ja’Marr Chase.' },
      { type: 'paragraph', text: 'James received 2.2 points.' },
      { type: 'paragraph', text: 'James lost by 2.6.' },
      {
        type: 'paragraph',
        text: 'I am not going to insult a room full of adults by connecting those three sentences. I will leave them stacked where they are, like a body.',
      },
      { type: 'heading', text: 'THE SCOREBOARD' },
      {
        type: 'paragraph',
        text: 'A portion of my funding is contingent on bookkeeping. Six results, then back to the autopsies.',
      },
      {
        type: 'scoreboard',
        rows: [
          { top: 'Mr. Anderson', topScore: 197.4, bottom: 'Dad Bod', bottomScore: 148.9 },
          { top: 'Da Reigning Champ', topScore: 166.0, bottom: 'Tyler’s Talented Team', bottomScore: 153.3 },
          { top: 'Nobody Knows', topScore: 150.7, bottom: 'Substation Superstars', bottomScore: 81.2 },
          { top: 'Bree’s Badass Boys', topScore: 124.4, bottom: 'All Bark, All Bite', bottomScore: 119.9 },
          { top: 'Nix Pix a Puka Six', topScore: 118.1, bottom: 'Burrow My Burden', bottomScore: 102.4 },
          { top: 'PKM Playmakers', topScore: 114.0, bottom: 'Soft Tissue Issues', bottomScore: 111.5 },
        ],
      },
      {
        type: 'stat',
        label: 'The spread, week one',
        value: '197.4 down to 81.2',
        note: 'A 116.2-point gap between the best and worst lineups in a twelve-team league. In a normal season that is a December outlier. Here it was a Sunday.',
      },
      { type: 'heading', text: 'Mr. Anderson Scored 197 And The Machine Still Called Them An Idiot' },
      {
        type: 'paragraph',
        text: '197.4. Thirty-one and a half clear of second place. More than double what the last-place lineup managed. Caleb Williams 41.3. Josh Allen 39.7. David Montgomery 27.4 against an 11.7 projection, which is less a performance than a clerical error in Jesse’s favor.',
      },
      {
        type: 'paragraph',
        text: 'By every measure a scoreboard understands, that was a masterpiece.',
      },
      { type: 'paragraph', text: 'The optimizer took one look at it and laughed.' },
      {
        type: 'paragraph',
        text: 'Jesse’s best legal lineup was worth 238.2. Christian Watson put up 29.7 in cold storage, Chuba Hubbard 22.2 on the shelf beside him. Arrange the right names in the right slots and that roster beats the best score anybody in this league produced all week by forty points.',
      },
      {
        type: 'paragraph',
        text: 'The Bench Bum is supposed to be a participation ribbon for somebody who lost badly and knows exactly why. Jesse won by 48.6 and earned it anyway. That is a brand new specimen and I am naming it after him.',
      },
      {
        type: 'paragraph',
        text: 'Congratulations, Jesse. You are the most talented manager in this league and you are leaving money on the table like a tourist.',
      },
      { type: 'heading', text: 'Tyler Scored 153.3 One Man Short And Lost Anyway' },
      {
        type: 'paragraph',
        text: 'Here is the thought I asked you to hold. Tyler’s Talented Team scored 153.3, the second-highest total in the league. Drop that number into four of the six matchups this week and Tyler wins comfortably, opens 1-0, and none of us discusses it again.',
      },
      { type: 'paragraph', text: 'Tyler drew the champion. Tyler lost by 12.7. Tyler also did all of that while one of ten starting slots returned half a point.' },
      {
        type: 'paragraph',
        text: 'And before anybody gets clever in the group chat: that was a defensible Sunday-morning decision made by somebody with no access to the future. Young and Rodgers sat behind Darnold projected 19.4 and 18.5 — noise, not a gap. The experiment simply lost its subject on the fifth snap, and no amount of preparation covers that. I roast bad methodology. I do not roast a specimen walking out of the building.',
      },
      {
        type: 'paragraph',
        text: 'Which is exactly what makes it the cruelest line on this page. Tyler played nine-tenths of a lineup from the opening drive of the season, posted a number that beats two thirds of this league, and lost. The Bad Beat is not an insult. It is a coroner’s finding.',
      },
      {
        type: 'paragraph',
        text: 'Bryce Young, meanwhile, spent that same afternoon throwing for 361 and three scores in the highest-scoring game in Week 1 history — 38.4 points, from Tyler’s bench, in a week that was already lost. The Understudy is the most tasteless award in the library and it landed on the manager who least deserved to be handed anything.',
      },
      {
        type: 'paragraph',
        text: 'Tyler will win ten games this season. Tyler will also spend every one of them being reminded about coming up short in Week 1.',
      },
      { type: 'heading', text: 'Colin Did All The Work And Then Refused To Collect' },
      {
        type: 'paragraph',
        text: 'Full credit, sincerely, no notes: Colin identified Stefon Diggs as the best available free agent, spent the claim, cut Travis Hunter for the spot, and watched Diggs deliver 13.5 against a 7.5 projection. The whole waiver process executed flawlessly, by a manager doing homework on a Tuesday night while you slept.',
      },
      { type: 'paragraph', text: 'Colin then benched him.' },
      {
        type: 'paragraph',
        text: 'Diggs sat. Beside him sat Tyler Shough, who scored 33.2. Those two combined for 46.7 points — roughly forty percent of everything Colin actually started — and Colin won by 15.7 regardless, the most infuriating detail in this document.',
      },
      {
        type: 'paragraph',
        text: 'There is a version of this league in which Colin is genuinely frightening. It requires Colin to take Colin’s advice. Until then we have a manager who does the reading, shows the work, reaches the correct answer, and then forgets to turn in the assignment. Gonna need more follow through, Colin.',
      },
      { type: 'heading', text: 'The Champ Was Down 46.7 And Did Not Break A Sweat' },
      {
        type: 'paragraph',
        text: 'At some point during the Sunday afternoon window, Chenell was trailing by 46.7 points. That is not a deficit. That is a diagnosis.',
      },
      {
        type: 'paragraph',
        text: 'The comeback had a postmark on it. Isaiah Likely — who plays for the Giants now, a fact I recommend the rest of you commit to memory — posted 23.8 against a 7.6 projection, and Dak Prescott added 19.4 for Dallas. Chenell owned both ends of the same Sunday night game and billed it for 43.2 points.',
      },
      { type: 'paragraph', text: 'Final: 166.0 to 153.3.' },
      {
        type: 'paragraph',
        text: 'All of that while Chenell’s kicker and defense combined for exactly 2.0 points. One apiece, against projections of 9.1 and 9.3. Two unmanned roster spots, a 46.7-point hole, and a win. Something deeply unfair is happening here and I intend to investigate it.',
      },
      {
        type: 'paragraph',
        text: 'One week in and this title defense already feels less like a competition than an inevitability. The crown is doing structural damage to eleven people’s self-esteem.',
      },
      {
        type: 'paragraph',
        text: 'Somebody intervene before this becomes a documentary.',
      },
      { type: 'heading', text: 'Doug Played A Perfect Game Against Somebody Who Was Asleep' },
      {
        type: 'paragraph',
        text: 'Nobody Knows scored 150.7. The best lineup Doug’s roster could legally field also scored 150.7. Not a point misplaced. Justin Jefferson 27.2, Ashton Jeanty 29.7, and every last decision correct on the first attempt.',
      },
      { type: 'paragraph', text: 'Doug won by 69.5.' },
      {
        type: 'paragraph',
        text: 'Doug could have benched three starters at random, gone outside, and still won by thirty.',
      },
      {
        type: 'paragraph',
        text: 'The one manager who got every call right is the one manager who needed none of them. I cannot decide whether that is the most impressive thing on this page or the cruelest.',
      },
      { type: 'heading', text: 'The Trade Where Everybody Won And Everybody Lost' },
      {
        type: 'paragraph',
        text: 'On the fourth of September, Justin sent Trevor Lawrence and Rome Odunze to James for Brock Purdy and MarShawn Lloyd. Clean. Two for two. Adults negotiating in good faith, which around here is itself a minor scandal.',
      },
      {
        type: 'paragraph',
        text: 'Week one: Purdy scored 28.1 for Justin, Lawrence 34.1 for James. Both quarterbacks showed up. Both halves of the deal did exactly what they were built to do.',
      },
      {
        type: 'paragraph',
        text: 'Justin then posted 81.2, the lowest in the league, and lost by 69.5. James then lost by 2.6 because the best receiver in football caught two passes for twelve yards.',
      },
      {
        type: 'paragraph',
        text: 'Two managers made a good trade and the universe billed them both anyway. Get it framed.',
      },
      { type: 'heading', text: 'The Rest Of The Petri Dish' },
      {
        type: 'paragraph',
        text: 'Mike won the closest game of the week, by 2.6, with the week’s lowest winning score of 114.0 — of which Jaxson Dart was 32.6. Twenty-nine percent of a victory from one rookie quarterback, and three awards for an afternoon of bare minimum executed with surgical precision. The Cat Burglar takes only what the job requires and is out the window before the lights come on. Not pretty. 1-0.',
      },
      {
        type: 'paragraph',
        text: 'Bree finished 4.3 off her projection and won by 4.5, the most Bree result available to modern science, and I mean that as a compliment to nobody’s entertainment value. Kenneth Walker 32.6, Jalen Hurts 30.7, and Kirk Cousins posting 21.8 on the bench as a reminder that this league has more startable quarterbacks than places to start them.',
      },
      {
        type: 'paragraph',
        text: 'Keshia lost by 4.5 with a lineup running from Jordan Love at 24.5 down to Matthew Stafford at 5.1 — a spread of 19.4, the flattest in the league. Everybody chipped in, nobody carried, and the whole thing had the energy of a group project. The Steelers defense turned in the league’s best D/ST performance at 21.0: a lovely thing to own, a grim thing to need.',
      },
      {
        type: 'paragraph',
        text: 'Jay made six roster moves — three free agents, one lineup change, two trips to injured reserve — and posted 148.9, beating seven of the other eleven teams. Jay drew the 197.4. There is no lesson here. Sometimes you do everything right and the experiment kills you anyway.',
      },
      {
        type: 'paragraph',
        text: 'Prayers up for Evan and Kyler Murray, whose Minnesota debut ended early and took the rest of Evan’s team down with him. Evan posted a total score of 102.4 and lost by 15.7. Some variables are not yours to control. We’ll all hope for a cleaner sample next week.',
      },
      { type: 'heading', text: 'THE FINDINGS' },
      {
        type: 'paragraph',
        text: 'One week. Twelve subjects. A scoring environment that broke a record older than most of this room, and a table in which the highest scorer left forty points on the bench, the second-highest scorer lost, and the perfect lineup won by a margin that made perfection pointless.',
      },
      {
        type: 'paragraph',
        text: 'Now the hot takes, delivered with the absolute confidence of a man holding no evidence.',
      },
      {
        type: 'paragraph',
        text: 'Chenell does not lose in September. Print it. Bring it back to me in three weeks when I am wrong and I will eat the page on camera.',
      },
      {
        type: 'paragraph',
        text: 'Jesse has the most dangerous roster in this league and is, at present, its second-most dangerous manager.',
      },
      {
        type: 'paragraph',
        text: 'And Tyler’s 153.3 will finish the season as the highest losing score anybody posts, which is the sort of record that follows a person all the way to their funeral.',
      },
      {
        type: 'paragraph',
        text: 'Check your lineups. Play your quarterbacks. Somebody stand over Colin until the assignment is handed in.',
      },
      {
        type: 'paragraph',
        text: 'The lab is open. Week two begins Thursday. Try to be worth writing about.',
      },
    ],
  },
  {
    slug: 'week-0-the-lab-opens',
    week: 0,
    title: 'The Lab Opens',
    summary:
      'Twelve managers, thirteen weeks, one trophy. Before a single snap, here is what everyone is walking into — and the one format detail most likely to be misread on draft night.',
    publishedAt: '2026-09-01',
    published: true,
    author: BURNER,
    body: [
      {
        type: 'paragraph',
        text: 'Nobody has scored a point yet, which makes this the only week all season where everyone is right about their team. Enjoy it.',
      },
      {
        type: 'paragraph',
        text: 'The Lab Rats enter their second season with the same twelve managers and one meaningful difference: Chenell Basilio is defending something now. Last year she was another name in the table. This year her avatar has a crown on it, and the other eleven teams have spent an offseason thinking about how to take it off.',
      },
      { type: 'heading', text: 'What the format is asking of you' },
      {
        type: 'paragraph',
        text: 'Thirteen weeks of regular season, six playoff berths, and a first-round bye for the top two seeds. That last detail matters more than it sounds. The difference between the second and third seed is an entire extra week of not being eliminated.',
      },
      {
        type: 'stat',
        label: 'Starting lineup',
        value: 'QB · RB · RB · WR · WR · TE · FLEX · OP · D/ST · K',
        note: 'The OP slot accepts a quarterback. This is a superflex league, whether or not everyone drafts like it.',
      },
      {
        type: 'paragraph',
        text: 'That superflex slot is the single biggest strategic fact about this league, and the one most likely to be misread on draft night. A second startable quarterback is worth more here than a third receiver, and whoever works that out at pick forty instead of pick ninety will spend October looking clever.',
      },
      { type: 'heading', text: 'Seeding, and how ties actually break' },
      {
        type: 'paragraph',
        text: 'Head-to-head record breaks a tie before points for. Practically: a win over the team you are level with in December is worth more than the forty points you hung on somebody in September. Remember that in week eleven, when a matchup looks meaningless.',
      },
      {
        type: 'quote',
        text: 'Every league has one manager who checks the standings on Tuesday morning. This year there will be twelve.',
      },
      {
        type: 'paragraph',
        text: 'The draft is Thursday. After that the scoreboard stops being hypothetical, and this page stops being an introduction.',
      },
    ],
  },
]

/**
 * Newest first, by the date it was actually published.
 *
 * ⚠️ SORT ON `publishedAt`, NOT ON WEEK AND SERIES. The first version ordered
 * by week and then broke ties alphabetically on the series name, with a comment
 * claiming Monday's preview would sort BELOW Tuesday's recap. It does the
 * opposite: `'miracles'.localeCompare('recap')` is negative, so the Monday
 * preview led the archive and the lead-story slot showed the older piece.
 *
 * A date is the only thing that actually means "most recent", and it keeps
 * meaning that for any series added later without anybody having to remember a
 * rule about alphabetical order. `week` is the tiebreak for two posts sharing a
 * date; beyond that, declaration order wins, and new entries go on top.
 */
export const publishedRecaps = (): Recap[] =>
  RECAPS.filter((r) => r.published)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.week - a.week)

export const seriesOf = (r: Recap): Series => r.series ?? 'recap'

/** The chip and the cover numeral. Honors weekLabel; week 0 is the preseason. */
export const weekLabelOf = (r: Recap, { short = false } = {}): string => {
  if (r.weekLabel) return r.weekLabel
  if (r.week === 0) return short ? 'Pre' : 'Preseason'
  return short ? `W${r.week}` : `Week ${r.week}`
}

export const recapBySlug = (slug: string): Recap | null =>
  RECAPS.find((r) => r.slug === slug && r.published) ?? null
