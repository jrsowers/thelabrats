/**
 * Flags pronouns near a manager's name that do not match that manager's own.
 *
 *   npx tsx .claude/skills/fantasy-weekly-recap/scripts/check-pronouns.ts [week]
 *
 * The original version flagged *every* gendered pronoun near a manager, because
 * the league's pronouns were unknown and they/them was the safe default. James
 * supplied the real list on 2026-09-15 (`src/content/managers.ts`), so this now
 * asks a much sharper question: is this the RIGHT pronoun for the person named?
 *
 * A "she" in a sentence about Colin is a genuine bug. A "he" in a sentence about
 * Chenell is usually an NFL player — the player pool is all men — but it is
 * exactly the sentence worth reading twice, so it still prints, marked.
 *
 * ⚠️ STILL A REVIEW AID, NOT A GATE. "Colin then benched him" is correct, because
 * `him` is Stefon Diggs. No pattern can separate that from a real mistake
 * without understanding the sentence, and a noisy gate gets ignored — which is
 * worse than no gate.
 *
 * ⚠️ IT ONLY LOOKED AT PRONOUNS, AND THAT IS NOT WHERE THE SEASON'S REAL
 * MISGENDERINGS WERE. The week 13 recap shipped "the three men he was placed
 * above. He lost to Colin, he lost to Bree, he lost to Mike" — one of those
 * three is a woman. Every PRONOUN in that sentence is correct; the error is a
 * collective noun, and this file did not look for one. Four sentences in that
 * recap called mixed groups of managers "men" and all four passed clean.
 *
 * So there is now a second pass for gendered collective nouns, below. This
 * league has three women in it and almost every group noun in the copy is
 * describing a group that includes one of them.
 *
 * ⚠️ AND IT CRIED WOLF SEVEN TIMES ACROSS WEEKS 9-12, WHICH IS PROBABLY WHY
 * NOBODY READ IT. Every one was a sentence whose subject was established a
 * sentence earlier: "...after Evan put 77.1 on her" flagged `her` as wrong
 * because only Evan is named IN THAT SENTENCE. Pronouns reach backwards across
 * a paragraph, so the antecedent window is now the paragraph, and a pronoun
 * answered earlier in it is a quiet note rather than an alarm.
 */
import { RECAPS, type RecapBlock } from '../../../../src/content/recaps'
import {
  MANAGER_FIRST_NAMES, pronounsFor, hasKnownPronouns,
} from '../../../../src/content/managers'

const GENDERED = /\b(he|him|his|she|her|hers|they|them|their)\b/gi

const blockText = (b: RecapBlock): string => {
  switch (b.type) {
    case 'stat': return `${b.label} ${b.value} ${b.note ?? ''}`
    case 'scoreboard': return b.rows.map((r) => `${r.top} ${r.bottom}`).join(' ')
    case 'paragraph':
    case 'heading':
    case 'quote': return b.text
    default: {
      const _exhaustive: never = b
      return _exhaustive
    }
  }
}

const week = process.argv[2] ? Number(process.argv[2]) : null
let wrong = 0
let review = 0

const namesIn = (text: string) =>
  MANAGER_FIRST_NAMES.filter((m) => new RegExp(`\\b${m}\\b`).test(text))

const pronounsOf = (managers: string[]) => new Set(
  managers.filter(hasKnownPronouns).flatMap((m) => {
    const p = pronounsFor(m)
    return [p.subject, p.object, p.possessive, p.possessivePronoun, p.reflexive]
  }),
)

for (const r of RECAPS) {
  if (week != null && r.week !== week) continue
  // A pronoun's antecedent is usually in an earlier sentence of the same
  // paragraph, so sentences are checked individually but resolved against the
  // whole block. Checking a sentence in isolation is what produced seven false
  // alarms in a row and taught everyone to ignore the output.
  const blocks = [r.title, r.summary, ...r.body.map(blockText)]
  // The window is this paragraph AND the one before it. Burner writes in sets,
  // and a run of paragraphs about one manager names her once and then says
  // "she" for six sentences — which is good prose and was being reported as
  // six errors.
  const lines = blocks.flatMap((t, i) =>
    t.split(/(?<=[.!?])\s+/).map((line) => ({ line, block: `${blocks[i - 1] ?? ''} ${t}` })))

  for (const { line, block } of lines) {
    const named = namesIn(line)
    if (named.length === 0) continue

    const found = [...new Set((line.match(GENDERED) ?? []).map((w) => w.toLowerCase()))]
    if (found.length === 0) continue

    // Every pronoun any named manager in this sentence could legitimately take.
    const allowed = pronounsOf(named)
    const mismatched = found.filter((w) => !allowed.has(w))
    if (mismatched.length === 0) continue

    // Answered by somebody named in this paragraph or the one before? Then it
    // is ordinary English, not a mistake.
    const inParagraph = pronounsOf(namesIn(block))
    const unanswered = mismatched.filter((w) => !inParagraph.has(w))

    // Three very different situations, and lumping them together made the
    // first run cry wolf on three correct sentences out of four.
    //
    //   she/her near a he/him-only sentence  → almost certainly a real bug;
    //        nothing else in the sentence can be taking it.
    //   he/him near a she/her-only sentence  → usually an NFL player, since the
    //        player pool is all men. Worth a glance, rarely wrong.
    //   they/them/their                      → not a bug at all. Legitimately
    //        plural ("both of them belong to Chenell") or generic ("follows a
    //        person to their funeral") — but ALSO how the old neutral-default
    //        copy reads, so it is the category actually worth revisiting now
    //        that real pronouns exist.
    const NEUTRAL = new Set(['they', 'them', 'their'])
    const MASC = new Set(['he', 'him', 'his'])
    const neutral = mismatched.filter((w) => NEUTRAL.has(w))
    const gendered = mismatched.filter((w) => !NEUTRAL.has(w))
    const likelyBug = unanswered.some((w) => !NEUTRAL.has(w) && !MASC.has(w))
    const answeredEarlier = gendered.length > 0 && unanswered.length === 0

    let tag: string
    if (likelyBug) { tag = '‼ WRONG PRONOUN'; wrong += 1 }
    else if (answeredEarlier) { tag = '· subject named earlier nearby'; review += 1 }
    else if (gendered.length > 0) { tag = '· probably a player'; review += 1 }
    else { tag = '○ neutral — can it be specific now?'; review += 1 }

    console.log(`\n  ${tag}  week ${r.week} · names ${named.join(', ')}`)
    console.log(`     unmatched: ${(likelyBug || gendered.length ? gendered : neutral).join(', ')}`)
    console.log(`     ${line}`)
  }
}

/* ============================================================
   Gendered collective nouns — where the real misgenderings were
   ============================================================ */

/**
 * Plural group nouns only.
 *
 * Singular "the man in last place" is almost always right and almost always
 * sits in a sentence that names somebody else, so flagging it buries the
 * signal. The plural is the dangerous one: a group noun in this league is
 * nearly always describing a group of managers, and three of the twelve
 * managers are women. Four sentences in one recap called a tied group of Evan,
 * Colin, Mike and Bree "men".
 *
 * Deliberately NOT a gate. An NFL pairing is legitimately "two men left", and
 * no pattern tells that from "the two men who earned a week off" when one of
 * them is Chenell. A human reads the list; the list is about one line per
 * recap, which is short enough to be read.
 */
const COLLECTIVE = /\b(men|guys|gentlemen|boys|lads|fellas|brothers|women|girls|ladies|sisters)\b/gi

let collective = 0
for (const r of RECAPS) {
  if (week != null && r.week !== week) continue
  const lines = [r.title, r.summary, ...r.body.map(blockText)]
    .flatMap((t) => t.split(/(?<=[.!?])\s+/))

  for (const line of lines) {
    // The one team name in this league that is a group noun.
    const text = line.replace(/Bree\u2019s Badass Boys/g, 'that team')
    const hits = [...new Set((text.match(COLLECTIVE) ?? []).map((w) => w.toLowerCase()))]
    if (hits.length === 0) continue
    collective += 1
    console.log(`\n  \u25c7 GROUP NOUN: ${hits.join(', ')}  week ${r.week}`)
    console.log('     Is this group managers or NFL players? If managers, does every')
    console.log('     one of them match it? Three of the twelve are women.')
    console.log(`     ${line}`)
  }
}

console.log(
  wrong === 0 && review === 0 && collective === 0
    ? '\nEvery pronoun near a manager matches that manager. Nothing to review.\n'
    : `\n${wrong} wrong, ${review + collective} to eyeball (${collective} group noun(s)). ` +
      'A pronoun about a MANAGER must match ' +
      'src/content/managers.ts; one about an NFL PLAYER is fine as-is. Neutral\n' +
      'phrasing is not an error, but it is often a leftover from when the ' +
      'pronouns\nwere unknown — and it usually reads better made specific.\n',
)
