import type { FryWord } from "@/data/fry1000";
import { EDITION_LABELS, getCubes, type Edition } from "@/lib/boggleSolver";
import {
  hundredRange,
  type BookLayout,
  type BookPage,
  type Scaffold,
} from "@/lib/bookLayout";
import {
  CalibrationRuler,
  CubeOutline,
  PrintCubeRow,
  PrintPage,
  PrintWordRow,
} from "./PrintPrimitives";

export type BookOptions = {
  name: string;
  edition: Edition;
  scaffold: Scaffold;
  showClues: boolean;
  showWordBank: boolean;
};

function PageHeading({
  eyebrow,
  title,
  detail,
}: {
  eyebrow: string;
  title: string;
  detail?: string;
}) {
  return (
    <header className="print-heading">
      <div>
        <p className="print-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {detail && <p className="print-heading-detail">{detail}</p>}
    </header>
  );
}

function Cover({
  layout,
  options,
}: {
  layout: BookLayout;
  options: BookOptions;
}) {
  const full = layout.words.length === 1000;
  return (
    <div className="book-cover-content">
      <div className="cover-topline">
        <span>A HANDS-ON WORD WORKSHOP</span>
        <span>{full ? "THE COMPLETE EDITION" : "A HUNDRED AT A TIME"}</span>
      </div>
      <p className="cover-scope">
        FRY{" "}
        {full
          ? "1–1000"
          : `${layout.words[0].rank}–${layout.words[layout.words.length - 1].rank}`}{" "}
        <span>•</span> {layout.words.length.toLocaleString()} WORDS
      </p>
      <h1>
        Boggle
        <br />
        <em>build.</em>
      </h1>
      <p className="cover-subtitle">
        Small cubes.
        <br />
        Big word discoveries.
      </p>
      <div className="cover-cube-art" aria-hidden="true">
        {"BUILD".split("").map((letter, index) => (
          <span key={index} className={`cover-art-cube cover-cube-${index}`}>
            {letter}
          </span>
        ))}
      </div>
      <div className="cover-description">
        <span className="cover-number">16</span>
        <p>
          real cubes. One reusable set.
          <br />A word-building journey from the first hundred onward.
        </p>
      </div>
      <div className="cover-nameplate">
        <p>THIS WORKBOOK BELONGS TO</p>
        <div>{options.name || " "}</div>
        <span>Student or classroom</span>
      </div>
      <div className="cover-edition">
        <strong>{EDITION_LABELS[options.edition]}</strong>
        <span>16 mm cube spaces · US Letter · Print at 100%</span>
      </div>
    </div>
  );
}

function HowTo() {
  return (
    <>
      <PageHeading
        eyebrow="START HERE"
        title="Make a little room for words."
        detail="A grown-up can help with the first print."
      />
      <p className="print-intro">
        You need one set of 16 Boggle cubes, a pencil, and this workbook. Take
        the cubes out of their tray. Turn them to find the letters you need.
      </p>
      <div className="howto-steps">
        {[
          [
            "01",
            "Spread out all 16 cubes",
            "Use your whole set again for each new word. You do not need to connect letters in the Boggle tray.",
          ],
          [
            "02",
            "Build from left to right",
            "Set one real cube inside each empty square. Turn a cube to show the right letter.",
          ],
          [
            "03",
            "Leave anchor tiles uncovered",
            "A shaded square already supplies its letter. It gives you one extra letter when your cubes cannot.",
          ],
          [
            "04",
            "Write it. Read it. Check it.",
            "Copy the completed word, say it aloud, and check the boxes. Clear the cubes before the next word.",
          ],
        ].map(([number, title, text]) => (
          <div className="howto-step" key={number}>
            <b>{number}</b>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="print-rule-pair">
        <div>
          <h3>Qu is one cube.</h3>
          <PrintCubeRow word="quick" edition="modern" scaffold="trace" />
          <p>The letters q and u travel together on a single Qu face.</p>
        </div>
        <div>
          <h3>An apostrophe is not a cube.</h3>
          <PrintCubeRow word="it's" edition="modern" scaffold="trace" />
          <p>Leave the printed punctuation between the cubes.</p>
        </div>
      </div>
      <div className="calibration-panel">
        <div className="calibration-title">
          <p className="print-eyebrow">BEFORE PRINTING THE WHOLE BOOK</p>
          <h3>Check the physical scale.</h3>
        </div>
        <div className="calibration-test">
          <div
            className="physical-test-box"
            aria-label="16.0 millimeter square"
          >
            <CubeOutline square />
            <span>16.0</span>
            <small>mm</small>
          </div>
          <p>
            Place one cube on this square.
            <br />
            Each outer edge must measure <strong>16.0 mm</strong>.
          </p>
        </div>
        <CalibrationRuler />
        <p className="print-important">
          Choose <strong>US Letter</strong>, <strong>100% / Actual Size</strong>
          , <strong>no margins</strong>, and turn{" "}
          <strong>headers and footers off</strong>. Never choose “Fit to page.”
        </p>
        <p className="print-small">
          Measure the ruler with a real ruler before using the book. Printer
          dialogs can override page size. Some Boggle editions use different
          cube sizes; this workbook is designed for 16 mm cubes.
        </p>
      </div>
    </>
  );
}

function Contents({ layout }: { layout: BookLayout }) {
  const trackerPages = layout.pages.filter((page) => page.kind === "tracker");
  const firstAnchor = layout.pages.find((page) => page.kind === "anchors")!;
  const cubes = layout.pages.find((page) => page.kind === "cubes")!;
  const answers = layout.pages.find((page) => page.kind === "answers")!;
  return (
    <>
      <PageHeading
        eyebrow="YOUR WORD-BUILDING JOURNEY"
        title="A thousand small steps."
      />
      <p className="print-intro">
        Work through one hundred at a time, or open to a word you want to
        practise. There is no timer and no race.
      </p>
      <div className="contents-list">
        <div>
          <span>How to use & scale calibration</span>
          <b>2</b>
        </div>
        <div>
          <span>Mastery tracker</span>
          <b>
            {trackerPages[0].number}
            {trackerPages.length > 1
              ? `–${trackerPages[trackerPages.length - 1].number}`
              : ""}
          </b>
        </div>
      </div>
      <div className="contents-chapters">
        {layout.chapters.map((chapter) => (
          <div key={chapter.hundred}>
            <span className="contents-chapter-number">
              {String(chapter.hundred).padStart(2, "0")}
            </span>
            <span>
              <strong>The {ordinal(chapter.hundred)} hundred</strong>
              <small>Fry words {hundredRange(chapter.hundred)}</small>
            </span>
            <b>
              {chapter.firstPage}–{chapter.lastPage}
            </b>
          </div>
        ))}
      </div>
      <div className="contents-list">
        <div>
          <span>Appendix A · anchor words</span>
          <b>{firstAnchor.number}</b>
        </div>
        <div>
          <span>Appendix B · the 16-cube reference</span>
          <b>{cubes.number}</b>
        </div>
        <div>
          <span>Page-by-page answer key</span>
          <b>
            {answers.number}–{layout.pages.length}
          </b>
        </div>
      </div>
      <div className="print-note">
        <strong>Seven or eight words, then a fresh page.</strong>
        <p>
          Read the clue, check the word bank if you need it, and build. The
          number beside each word follows its place in the Fry list.
        </p>
      </div>
    </>
  );
}

function Tracker({ hundreds }: { hundreds: number[] }) {
  return (
    <>
      <PageHeading
        eyebrow="LOOK HOW FAR YOU HAVE COME"
        title="My word collection."
        detail="Colour a box when you can build its word independently."
      />
      {hundreds.map((hundred) => (
        <div className="tracker-hundred" key={hundred}>
          <div className="tracker-heading">
            <h3>The {ordinal(hundred)} hundred</h3>
            <span>Words {hundredRange(hundred)} · completed ______ / 100</span>
          </div>
          <div className="mastery-grid">
            {Array.from({ length: 100 }, (_, index) => (
              <span className="mastery-cell" key={index}>
                <i className="print-checkbox" />
                {(hundred - 1) * 100 + index + 1}
              </span>
            ))}
          </div>
        </div>
      ))}
      <div className="tracker-reflection">
        <h3>A word I am proud of</h3>
        <div className="reflection-line" />
        <h3>A word I want to try again</h3>
        <div className="reflection-line" />
        <p>
          Mastery grows with practice. Try a word again on another day before
          checking it off.
        </p>
      </div>
    </>
  );
}

function WordBank({ words }: { words: FryWord[] }) {
  // Alphabetical order makes the bank useful without giving away each row's answer.
  return (
    <div className="print-word-bank">
      <strong>WORD BANK</strong>
      <div>
        {[...words]
          .sort((a, b) => a.word.localeCompare(b.word))
          .map((entry) => (
            <span key={entry.rank}>{entry.word}</span>
          ))}
      </div>
    </div>
  );
}

function Anchors({
  page,
  layout,
  options,
}: {
  page: Extract<BookPage, { kind: "anchors" }>;
  layout: BookLayout;
  options: BookOptions;
}) {
  return (
    <>
      <PageHeading
        eyebrow={`APPENDIX A · ${page.part} / ${page.totalParts}`}
        title="A little help from an anchor."
        detail={`${layout.anchorWords.length} ${layout.anchorWords.length === 1 ? "word needs" : "words need"} a given tile in this edition and selection.`}
      />
      <p className="anchor-explanation">
        A cube can show only one letter at a time. Modern sets have one F cube
        and one cube shared by B and J. In words such as <strong>off</strong>,{" "}
        <strong>baby</strong>, and <strong>object</strong>, a printed anchor
        supplies the letter your set cannot spare. <strong>Suffix</strong> needs
        an anchor in both editions because its F and X letters compete for
        cubes.
      </p>
      <p className="anchor-directions">
        The shaded tile is part of the word. Leave it uncovered and build all
        the other letters.
      </p>
      {page.words.map((entry) => (
        <PrintWordRow
          key={entry.rank}
          entry={entry}
          edition={options.edition}
          scaffold="trace"
          showClues={false}
          showAnswer
        />
      ))}
      {page.words.length === 0 && (
        <div className="print-note">
          <h3>Every word in this chapter fits your set.</h3>
          <p>
            No anchors are needed for these 100 words with{" "}
            {EDITION_LABELS[options.edition]}. Keep this guide for words you
            meet later.
          </p>
        </div>
      )}
      <p className="print-small anchor-footnote">
        The matching solver checks the whole word. Anchor positions are selected
        automatically so every remaining letter has its own distinct physical
        cube.
      </p>
    </>
  );
}

function CubeReference({ edition }: { edition: Edition }) {
  return (
    <>
      <PageHeading
        eyebrow="APPENDIX B · KNOW YOUR SET"
        title="Six faces. Sixteen possibilities."
        detail={EDITION_LABELS[edition]}
      />
      <p className="print-intro">
        Find these 16 cubes in your box. Each row is one physical cube; its six
        faces stay together. The Qu face counts as one face and one space.
      </p>
      <div className="cube-reference-table">
        <div className="cube-reference-head">
          <span>CUBE</span>
          <span>THE SIX FACES</span>
        </div>
        {getCubes(edition).map((cube) => (
          <div className="cube-reference-row" key={cube.id}>
            <b>{String(cube.id + 1).padStart(2, "0")}</b>
            <div>
              {cube.faces.map((face, i) => (
                <span key={i}>{face}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="print-note">
        <strong>A different cube set?</strong>
        <p>
          Check the letters on your real cubes before printing. Select Modern or
          Classic in the book settings. Mixing distributions can change which
          words need anchors.
        </p>
      </div>
    </>
  );
}

function ordinal(number: number) {
  return [
    "",
    "first",
    "second",
    "third",
    "fourth",
    "fifth",
    "sixth",
    "seventh",
    "eighth",
    "ninth",
    "tenth",
  ][number];
}

export function BookDocument({
  layout,
  options,
  previewPage,
}: {
  layout: BookLayout;
  options: BookOptions;
  previewPage: number;
}) {
  const label =
    options.edition === "modern" ? "Modern 16-cube set" : "Classic 16-cube set";
  return (
    <>
      {layout.pages.map((page) => (
        <PrintPage
          number={page.number}
          total={layout.pages.length}
          active={page.number === previewPage}
          className={`book-${page.kind}`}
          label={label}
          key={page.number}
        >
          {page.kind === "cover" && <Cover layout={layout} options={options} />}
          {page.kind === "howto" && <HowTo />}
          {page.kind === "contents" && <Contents layout={layout} />}
          {page.kind === "tracker" && <Tracker hundreds={page.hundreds} />}
          {page.kind === "worksheet" && (
            <>
              <PageHeading
                eyebrow={`CHAPTER ${String(page.hundred).padStart(2, "0")} · FRY ${hundredRange(page.hundred)}`}
                title="Find it. Build it. Know it."
                detail={`Practice ${page.part} of ${page.totalParts} · Name: ${options.name || "__________________"}`}
              />
              <div className="print-worksheet-rows">
                {page.words.map((entry) => (
                  <PrintWordRow
                    key={entry.rank}
                    entry={entry}
                    edition={options.edition}
                    scaffold={options.scaffold}
                    showClues={options.showClues}
                  />
                ))}
              </div>
              {options.showWordBank && <WordBank words={page.words} />}
            </>
          )}
          {page.kind === "anchors" && (
            <Anchors page={page} layout={layout} options={options} />
          )}
          {page.kind === "cubes" && <CubeReference edition={options.edition} />}
          {page.kind === "answers" && (
            <>
              <PageHeading
                eyebrow={`APPENDIX B · ANSWER KEY ${page.part} / ${page.totalParts}`}
                title="Every word, in its place."
                detail="Numbers at left are workbook page numbers."
              />
              <div className="answer-key">
                <div className="answer-key-header">
                  <span>PAGE</span>
                  <span>FRY RANKS & WORDS, IN ROW ORDER</span>
                </div>
                {page.entries.map((entry) => (
                  <div className="answer-key-row" key={entry.number}>
                    <strong>{entry.number}</strong>
                    <p>
                      <span>
                        {entry.words[0].rank}–
                        {entry.words[entry.words.length - 1].rank}
                      </span>{" "}
                      {entry.words.map((word) => word.word).join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
              <p className="print-small answer-note">
                Fry Instant Words are presented in their published order.
                Context sentences are original. The app includes a source audit
                and checks every word against both cube distributions.
              </p>
            </>
          )}
        </PrintPage>
      ))}
    </>
  );
}

export { PageHeading, WordBank };
