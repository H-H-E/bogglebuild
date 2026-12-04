# Fry word data and physical-cube verification

## What is included

`src/data/fry1000.ts` contains **1,000 explicit records** with rank, word, hundred, and an original short context sentence. There are ten bands of exactly 100 words, 1,000 unique normalized word forms, and all 14 requested contractions. There are no runtime data downloads or placeholder sentences.

The app follows the commonly distributed ten-hundred Fry teaching sequence, with the four corrections listed below. Fry lists in school handouts differ in ordering and word forms. This project identifies its reference sequence instead of claiming that every circulating list is identical or that the app is an official Fry or Boggle product.

## Ranked reference

The ten **Sightwords.com Fry Sight Words** PDF handouts were checked on December 4, 2026. Read each of their four columns from top to bottom, then move to the next column. These provide the reference order and spelling except for the four documented corrections.

| Ranks | Reference PDF |
| --- | --- |
| 1–100 | https://sightwords.com/pdfs/word_lists/fry_1st_100.pdf |
| 101–200 | https://sightwords.com/pdfs/word_lists/fry_2nd_100.pdf |
| 201–300 | https://sightwords.com/pdfs/word_lists/fry_3rd_100.pdf |
| 301–400 | https://sightwords.com/pdfs/word_lists/fry_4th_100.pdf |
| 401–500 | https://sightwords.com/pdfs/word_lists/fry_5th_100.pdf |
| 501–600 | https://sightwords.com/pdfs/word_lists/fry_6th_100.pdf |
| 601–700 | https://sightwords.com/pdfs/word_lists/fry_7th_100.pdf |
| 701–800 | https://sightwords.com/pdfs/word_lists/fry_8th_100.pdf |
| 801–900 | https://sightwords.com/pdfs/word_lists/fry_9th_100.pdf |
| 901–1000 | https://sightwords.com/pdfs/word_lists/fry_10th_100.pdf |

The finished sequence has this SHA-256 digest, computed over the UTF-8 word forms in rank order joined by `\n`, without a trailing newline:

```text
f64352d089f3044cc3f32248a51aaa5754b94256224fa8bd98b97033c5405c6a
```

`npm run verify` checks the digest as well as the record counts. Changing a rank or word form requires an intentional source review and digest update.

## Corrections and cross-checks

| Rank | Reference handout prints | App uses | Corroboration |
| --- | --- | --- | --- |
| 89 | sit | its | The Fry list reproduced by permission in the ERIC document below includes `its` in the first hundred; source-site correction discussions also flag the transposition. |
| 545 | site | sit | CSUSB's ranked list has `sit` at this position; Bismarck's reprint also includes `sit` in the sixth hundred. Together with the rank-89 correction, this preserves `its` and `sit` once each. |
| 815 | mall | tail | CSUSB's list has `tail` in this position. |
| 980 | hoe | nor | CSUSB's list and the Schoolnotes tenth-hundred table have `nor` in this position. |

The suspect entries in the sixth, ninth, and tenth Sightwords.com PDFs were also inspected visually. `site`, `mall`, and `hoe` are printed in the documents, so they are not merely PDF extraction artifacts.

Cross-check sources:

- ERIC, document ED494290, reproduction of the Fry list from Fry, Kress, and Fountoukidis (1993), printed page 146 (PDF page 151): https://files.eric.ed.gov/fulltext/ED494290.pdf
- California State University, San Bernardino, *Edward Fry's 1000 Instant Words*, Myriam Capella checklist: https://www.csusb.edu/sites/default/files/Frys1000InstantWordsquickchecklist%20%281%29.pdf
- Bismarck Public Schools, *Fry Instant Word List*, reprinted with permission from *The Reading Teacher's Book of Lists*, fourth edition: https://learnbps.bismarckschools.org/pluginfile.php/156888/mod_glossary/entry/20151/Fry%20Instant%20Word%20List.pdf
- Schoolnotes, *Fry Instant Words*: https://schoolnotes.com/files/BCCSKA/Fry1000inwords.pdf
- K12reader, complete ten-hundred handouts, used as an additional comparison: https://www.k12reader.com/Fry-Words/fry_complete_1000.pdf

CSUSB was not copied wholesale: that PDF also prints `dy`, `inerest`, and `dillars`, and its first three bands differ in ordering. The app uses one specified ranked baseline with a small, explicit correction log. Other retained baseline forms include `words`, `called`, `years`, `things`, `means`, `eyes`, `mountains`, and `scientists`. Matching a classroom's different print edition may therefore require searching by word instead of rank.

Typographic curly apostrophes are normalized to ASCII `'`. Capitalization is retained for `I`, `I'll`, and proper names. For the historical word `Indian`, the original context sentence uses the contemporary country-of-India sense. The word data are attributed to the Fry teaching sequence; **all context sentences and all app/workbook designs were written for this project**, not copied from the reference worksheets. No downloaded source PDF is included in the repository.

## The 14 contractions

| Rank | Word | Physical letter cubes |
| --- | --- | --- |
| 228 | don't | 4 |
| 300 | it's | 3 |
| 322 | didn't | 5 |
| 392 | I'll | 3 |
| 501 | can't | 4 |
| 689 | let's | 4 |
| 699 | couldn't | 7 |
| 720 | you're | 5 |
| 812 | won't | 4 |
| 820 | wasn't | 5 |
| 903 | we'll | 4 |
| 909 | isn't | 4 |
| 914 | wouldn't | 7 |
| 974 | doesn't | 6 |

An apostrophe is always a separator, never a cube or a hole for a cube. A `Qu` face consumes one slot, including in `questions`, `quickly`, `square`, `equation`, `quite`, `quiet`, and `equal`.

## Dice model and matching

`src/lib/boggleSolver.ts` uses the exact Modern and Classic 16-cube distributions specified in the project brief. It preserves all six faces, including repeated faces and the single `Qu` face. A repeated face on one cube is **not** an extra cube.

The spelling activity permits learners to choose and turn cubes freely. It does not enforce the neighboring-letter or fixed-face rules of a shaken Boggle word-search board.

Each letter position is a left vertex and each distinct physical cube is a right vertex. An edge exists only when the cube has the required face. Augmenting-path maximum bipartite matching assigns the maximum possible number of physical cubes. The unmatched positions are the minimum necessary printed anchors. No exception list is used to produce anchor decisions.

Tie-breaking is deterministic: scarce faces are considered first, repeated letters are ordered left to right, and `J` is considered last. This prints the second scarce `F` or `B`, and the `J` in the B/J collision words. It changes the location of an equally optimal anchor, not the maximum matching size.

`canCompleteWithAssignments` re-solves the unfilled part after a possible player move. This prevents assigning the only B cube to an A slot and leaving a later B impossible, even when that A placement is locally valid. It also rejects reused cube IDs, wrong faces, invalid slot IDs, duplicate slot aliases, and placing a physical cube on an anchor.

## Verified results

| Edition | No anchor | One anchor | More than one | Playable with printed anchors |
| --- | ---: | ---: | ---: | ---: |
| Modern | 988 | 12 | 0 | 1,000 |
| Classic | 999 | 1 | 0 | 1,000 |

The twelve Modern collisions are `off`, `different`, `difference`, `difficult`, `effect`, `office`, `baby`, `probably`, `job`, `object`, `subject`, and `suffix`.

In Classic, only `suffix` needs an anchor. The X is on `BIFORX`, which is also one of the two F cubes. Two Fs plus X demand three uses of only two cubes. One printed F leaves one F cube and one X cube available.

Run the durable verification locally:

```sh
npm ci
npm run verify
npm test
```

Verification checks all 2,000 word/edition combinations for deterministic assignments, correct faces, distinct cube IDs, minimum expected anchor totals, non-cube apostrophes, and every prefix of the returned placement. Solver tests also compare adversarial examples with an independent subset-search oracle, rather than only testing the matching algorithm against itself.
