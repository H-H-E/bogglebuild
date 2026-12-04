# Boggle Build

A complete hands-on spelling lab for the Fry 1,000 teaching sequence. One physical 16-cube Boggle set powers a calibrated print workbook, a browser spelling game, an iPad touch board, and a real-cube screen mat.

Built with **Next.js 16 App Router, TypeScript, React, and Tailwind CSS**. Vercel detects the framework automatically. No application environment variables, accounts, database, paid services, or API keys are required.

## Start locally

Use Node.js 22 or newer.

```sh
git clone https://github.com/H-H-E/bogglebuild.git
cd bogglebuild
npm ci
npm run verify
npm run dev
```

Open http://localhost:3000.

## The four experiences

| Route | What it does |
| --- | --- |
| `/` | Learning launchpad, all ten hundreds, searchable word collection, mastery checkboxes, and JSON progress backups. |
| `/play` | Guided Build, Audio Dictation, Physical Desk Companion, Quick-build and Discovery trays, Modern or Classic cubes. |
| `/play?mode=tablet` | Compact iPad/touch layout with the word mat and all 16 cubes visible together, real pointer dragging, tap placement, and fullscreen. |
| `/book` | Complete print-ready book or one selected hundred, with live page navigation and customizable teaching supports. |
| `/worksheet` | A one-page mat containing up to seven selected Fry words, with individual letter hints you can toggle in the preview. |

Useful deep links:

```text
/play?rank=173
/play?hundred=5
/play?mode=dictation
/play?mode=physical
/play?mode=tablet
/play?rank=876&edition=classic&tablet=1
```

### Practice and touch controls

- Tap a cube to place it in the active square. Tap another empty square to choose that position.
- Drag cubes from the tray into empty squares with a mouse, finger, or stylus. Dragging uses Pointer Events and does not depend on desktop-only HTML drag-and-drop.
- Tap a placed cube to return it. “Return last cube” and Backspace undo the most recent placement, including out-of-order builds.
- Type A–Z to build. Type `q` for the single `Qu` cube; the following `u` is optional. The preprinted anchor letters are optional when typing the whole word.
- Press Enter to check when focus is outside an interactive control. Check/Next buttons are available for touch and assistive technology.
- Quick-build turns the needed face up when a suitable cube is placed. Discovery lets learners turn through all six faces before placing the cube. Keyboard input remains an automatic face-selection shortcut in either mode.
- Every proposed move is checked against the *remaining* cubes. A locally valid letter cannot consume a cube that is indispensable later in the word.
- Selecting a new mode or cube edition starts a fresh round. Skipping a word does not award mastery.

Audio Dictation keeps the answer and its sentence hidden until the word is solved. Listen reads the word and its original context sentence through the browser's Web Speech API. Voice and rate selections remain in place between words. If speech is unavailable or a voice fails, the interface offers a readable Guided Build fallback. Available voices and network requirements depend on the device's speech engine; no speech API key is used.

Physical Desk Companion displays the target and its required anchors while the learner builds with real blocks. “Check my build” reveals a comparison. Mastery is recorded only when the learner or adult confirms “It matches!” The app does not use a camera to detect or grade physical blocks.

### iPad and physical cubes on the screen

Use `/play?mode=tablet` for digital cubes. Practice settings collapse to give the mat and the four-by-four tray more room. At landscape tablet sizes, they sit side by side. Long words scroll within the mat while the tray stays available. Fullscreen works where the browser supports it. On iPad, Share → Add to Home Screen opens the app in a roomier standalone view; icons and a web manifest are included.

For real blocks directly on the tablet, choose **Real cubes**, then **Place real cubes on the screen**. Adjust the test square against an actual 16 mm cube, or measure its 100 mm ruler. The chosen screen-pixel size persists locally. Check it again after browser zoom, rotation, or moving to another display. CSS millimeters alone do not determine the physical size of a tablet screen. The calibrated mat never shrinks its cubes to fit.

## The complete printable workbook

The default Modern edition contains **145 US Letter pages**:

| Section | Pages |
| --- | ---: |
| Cover, how-to/calibration, contents | 3 |
| All 1,000 mastery checkboxes, two hundreds per page | 5 |
| Ten chapters, 13 practice pages per hundred | 130 |
| The twelve Modern anchor words | 2 |
| Sixteen-cube distribution reference | 1 |
| Page-by-page answer index | 4 |
| **Total** | **145** |

Each hundred is balanced into nine eight-word pages and four seven-word pages. There are no two-word remainder pages. The Classic full book has 144 pages because only `suffix` needs an anchor spotlight.

Before printing, choose:

- Student or classroom name.
- Modern or Classic cube edition.
- Complete book or one Fry hundred.
- Blank squares with required anchors, a first-letter hint, or faint trace letters.
- Word bank visibility and sentence-clue visibility.

Context clues replace the target word with a blank. Word banks are alphabetized; the answer key preserves row order. Names, page references, chapter ranges, and answer indexes are generated from the selected book rather than maintained separately.

Click **Print / Save Complete Book as PDF** to open the browser's print dialog. The on-screen preview displays one page at a time, but printing includes the *entire selected book or chapter*.

### Physical print geometry

```text
Paper:             215.9 mm × 279.4 mm (US Letter)
Page margins:      0 in the browser's paged-media rules
Inner side inset:  8.95 mm
Usable row width:  198 mm
Cube:              16 mm × 16 mm, including the outline
Gap:               2.2 mm between items
Longest cube row:  11 × 16 mm + 10 × 2.2 mm = 198 mm
```

Print with **US Letter**, **100% / Actual Size**, **no margins**, and **headers and footers off**. Never use “Fit to page.” Print page 2 first and measure both the 16 mm test square and the 100 mm ruler. A printer driver can override browser settings, so the calibration page is the physical check.

Pages use `@page { size: letter portrait; margin: 0; }`, explicit page dimensions and page breaks. Word rows never split. Preview scaling is removed during print. Inline SVG outlines preserve vector precision instead of snapping CSS border widths to pixel boundaries. A shaded anchor also has a visible outline and label, so its meaning survives grayscale printing.

The seven-word custom worksheet uses the same print primitives and solver. Click an individual preview square to show or hide its hint. Required anchor letters cannot be removed. Search accepts a word fragment or a rank such as `#129`.

## Data and cube mathematics

All 1,000 records live in `src/data/fry1000.ts`, each with:

```ts
interface FryWord {
  rank: number;     // 1–1000
  word: string;
  hundred: number;  // 1–10
  clue: string;    // original, short context sentence
}
```

No word or clue is loaded from a service at runtime. The sequence is complete, with ten hundred-word bands, 1,000 unique word forms, and all fourteen contractions. The chosen ranked reference, four corrected transcription errors, alternative published forms, and source URLs are documented in [docs/data-sources.md](docs/data-sources.md). Circulating Fry handouts differ, so that document identifies the precise sequence used here. Context sentences and workbook designs are original to this project.

`src/lib/boggleSolver.ts` constructs a bipartite graph between letter positions and the 16 distinct physical cubes. An augmenting-path algorithm finds a maximum matching. Every unmatched position becomes a printed anchor, so the number of anchors is minimal. Anchors are calculated, not assigned from a word exception list.

The exact results for the included sequence are:

| Edition | Zero anchors | One anchor | Playable with anchors |
| --- | ---: | ---: | ---: |
| Modern | 988 | 12 | 1,000 |
| Classic | 999 | 1 | 1,000 |

Modern collisions are `off`, `different`, `difference`, `difficult`, `effect`, `office`, `baby`, `probably`, `job`, `object`, `subject`, and `suffix`. Stable tie-breaking selects the second scarce F or B, or the J in a B/J collision. In Classic, `suffix` needs a printed F because its X shares one of the two F cubes.

A `Qu` digraph becomes one slot and one face. Apostrophes become non-cube separators. Repeated letters on a single die are still one physical cube. `canCompleteWithAssignments` verifies that a partial build leaves a complete matching for every remaining non-anchor slot.

This is a spelling activity using freely turned cubes, not a search for adjacent letters on a shaken Boggle tray.

## Progress and privacy

Mastery is saved in `localStorage` under `bogglebuild.progress.v1`. The screen-calibration setting is also local. Student/classroom names only customize the current print view and are not stored in progress backups. There are no application analytics, accounts, remote progress services, or application API calls.

The dashboard exports a versioned JSON backup. Import checks format, version, date, rank bounds, file size, and duplicates before merging; it never discards existing mastery. Reset is an explicit two-step action. If browser storage is unavailable, practice continues in memory and the interface suggests exporting a backup. Clearing browser data removes locally saved progress.

## Verification

```sh
npm run verify       # Exhaustive Fry + dice verification
npm test             # Solver, data layout, and progress tests
npm run typecheck
npm run lint
npm run build
```

Or run the whole non-browser gate:

```sh
npm run check
```

The verifier checks the rank-order checksum, all 1,000 context sentences, the fourteen contractions, exact anchor totals, deterministic results, unique cube identities, face validity, and completable assignment prefixes for all 2,000 edition/word combinations. Unit tests also compare matching results with an independent subset-search oracle.

Browser tests use the production build:

```sh
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts and stops the production server automatically. Tests cover saved progress, backup validation, keyboard anchors, Qu and its shortcut, contractions, eleven-letter words, dictation fallback, actual touch dragging at 1024 × 768, Discovery rotation, physical self-checks, individual worksheet hints, all-page print bounds, and exact print dimensions.

For a preinstalled browser in a constrained development environment, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can optionally point to its executable. This is a test-runner override, not a deployment requirement.

GitHub Actions runs the solver, unit tests, TypeScript, ESLint, production build, and Chromium browser tests on pushes to `main` and pull requests. The type-check command generates Next.js route types first, so it also works on a fresh checkout. See [the verification record](docs/verification.md) for the measured print and browser results.

## Complete project structure

```text
bogglebuild/
├── .github/workflows/ci.yml
├── .gitignore
├── AGENTS.md
├── README.md
├── docs/
│   ├── data-sources.md
│   └── verification.md
├── public/
│   ├── apple-touch-icon.png
│   ├── icon-192.png
│   ├── icon-512.png
│   └── icon.svg
├── scripts/
│   └── verify-boggle-fry.ts
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── page.tsx
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   ├── manifest.ts
│   │   ├── play/page.tsx
│   │   ├── book/page.tsx
│   │   └── worksheet/page.tsx
│   ├── components/
│   │   ├── ProgressProvider.tsx
│   │   ├── SiteHeader.tsx
│   │   ├── play/PlayExperience.tsx
│   │   └── print/
│   │       ├── BookDocument.tsx
│   │       └── PrintPrimitives.tsx
│   ├── data/
│   │   └── fry1000.ts
│   ├── lib/
│   │   ├── boggleSolver.ts
│   │   ├── bookLayout.ts
│   │   └── progress.ts
│   └── styles/
│       ├── play.css
│       └── print.css
├── tests/
│   ├── book-layout.test.ts
│   ├── progress.test.ts
│   ├── solver.test.ts
│   └── e2e/app.spec.ts
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package.json
├── package-lock.json
├── playwright.config.ts
├── postcss.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```

Tailwind 3 is configured explicitly through `tailwind.config.ts` and PostCSS. Shared design tokens and responsive screen styles live in `globals.css`; the physical print rules live separately in `print.css`. Routes are prerendered as static content by Next.js. The app uses system fonts and local icons, with no build-time font fetches.

## Vercel deployment

Import **H-H-E/bogglebuild**, leave the framework preset as **Next.js**, use the repository root, and click Deploy. The normal `npm run build` and Next.js output defaults are sufficient. **Leave environment variables empty.** Subsequent commits to `main` deploy automatically when the Vercel Git integration is connected.

For a new local checkout and a CLI deployment:

```sh
git clone https://github.com/H-H-E/bogglebuild.git
cd bogglebuild
npm ci
npm run check
npx vercel --prod
```

The Vercel CLI asks you to sign in and choose the destination project if it is not already linked. It does not require adding any application secrets.

After making future edits, commit and push them with:

```sh
git add .
git commit -m "Update Boggle Build"
git push origin main
```

Boggle is a trademark of Hasbro. This independent educational project is not affiliated with or endorsed by Hasbro.
