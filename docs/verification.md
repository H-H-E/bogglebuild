# Verification record

Checked December 4, 2026. All results below describe the source delivered in this repository.

## Automated gates

| Check | Result |
| --- | --- |
| Exhaustive Fry + cube verification | Passed: 1,000 records, 1,000 context clues, ten hundreds, 14 contractions |
| Modern matching | 988 zero-anchor words, 12 one-anchor words, 1,000 playable |
| Classic matching | 999 zero-anchor words, suffix with one anchor, 1,000 playable |
| Edition/word assignments | 2,000 deterministic, valid, distinct-cube solutions; returned prefixes remain completable |
| Unit tests | 14 passed |
| Browser tests | 17 passed in Chromium |
| TypeScript | Passed |
| ESLint | Passed |
| Next.js production build | Passed; all four application routes prerendered |
| Production dependency audit | No vulnerabilities reported by npm audit at verification time |

The matching tests include an independent subset-search oracle for contentious words. The corpus verification also checks a documented SHA-256 over the full ranked sequence, preventing accidental word or rank changes.

## Browser coverage

Production browser tests exercise keyboard input, full spellings of anchor words, leading J anchors, Qu with and without an explicitly typed U, contractions, eleven-letter words, unique cube consumption, Discovery face rotation, undo after out-of-order placement, local mastery persistence, validated JSON imports, dictation with an unavailable speech API, physical self-check semantics, calibrated screen-size persistence, and custom hint toggles.

The tablet test uses actual Chromium touch events at a 1024 × 768 viewport. All sixteen cube faces and the word mat are visible together. It drags a cube into a slot, taps the remaining cubes, and checks the word. There is no horizontal page overflow. Long words scroll inside their mat, independently of the tray. The Discovery rotation controls also fit within this viewport and retain 44-pixel targets.

Screens were visually inspected at 1440 pixels wide and at a 390-pixel mobile width. Home, game, tablet, book, and worksheet routes produced no browser exceptions during the inspection.

## Actual printed PDF inspection

The production app was printed through Chromium with CSS page sizing and zero margins. PDF page geometry and vector outlines were inspected with PyMuPDF, and representative pages were rendered to PNG for visual review.

| Print selection | Pages | PDF size |
| --- | ---: | ---: |
| Full Modern, default blank squares | 145 | 1.907 MiB |
| Full Modern, trace letters and a 52-character name | 145 | 1.961 MiB |
| Classic, tenth hundred | 20 | 0.332 MiB |

Every page measures **612 × 792 points**, exactly US Letter. The full Modern book has 130 practice pages. Every practice word appears once; the twelve Modern anchor words are intentionally repeated in the appendix.

Measured visible SVG outline dimensions from the generated PDF:

- Cube width: **15.9990 mm**.
- Cube height: **15.9990 mm**.
- Calibration-ruler endpoint separation: **99.9960 mm**.

The tiny numerical differences from 16.0 and 100.0 mm are browser layout quantization. Inline SVG was used for outlines because CSS border strokes showed larger pixel snapping in the PDF. All non-anchor and anchor squares use the same physical dimensions.

Exhaustive browser bounds checks found no page-body descendant crossing the paper edges or footer, including the long-name trace mode. Visual checks covered the cover, how-to/calibration, mastery grids, eight-row practice pages, temperature and instruments rows, anchors, cube reference, and answer index. No blank pages, cropped words, missing rank labels, or footer collisions were found.

## Limits of this verification

The tablet checks are browser touch emulation, not a hands-on test of physical iPad hardware. Audio output depends on the voices installed on the actual device; synthesis invocation and unavailable-API handling are implemented, while audible voice quality must be judged on that device. PDF geometry is verified, but an individual printer driver can still rescale output. Measure page 2 after printing at 100% / Actual Size before putting real cubes on the workbook.

No Vercel deployment is implied by these checks. The project is ready to import using the standard Next.js preset without application environment variables.

## Repeat the checks

```sh
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
```
