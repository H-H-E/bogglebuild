"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookDocument,
  type BookOptions,
} from "@/components/print/BookDocument";
import { PaperStage } from "@/components/print/PrintPrimitives";
import {
  hundredRange,
  makeBookLayout,
  type BookScope,
  type Scaffold,
} from "@/lib/bookLayout";
import { EDITION_LABELS, type Edition } from "@/lib/boggleSolver";
import "@/styles/print.css";

export default function BookPage() {
  const [name, setName] = useState("");
  const [edition, setEdition] = useState<Edition>("modern");
  const [scope, setScope] = useState<BookScope>("all");
  const [showWordBank, setShowWordBank] = useState(true);
  const [showClues, setShowClues] = useState(true);
  const [scaffold, setScaffold] = useState<Scaffold>("blank");
  const [preview, setPreview] = useState(1);
  const layout = useMemo(
    () => makeBookLayout(scope, edition),
    [scope, edition],
  );
  const previewPage = Math.min(preview, layout.pages.length);
  const practiceCount = layout.pages.filter(
    (page) => page.kind === "worksheet",
  ).length;
  const options: BookOptions = {
    name,
    edition,
    scaffold,
    showClues,
    showWordBank,
  };

  return (
    <main id="main-content" className="print-workspace">
      <header className="print-workspace-header no-print">
        <div>
          <p className="print-kicker">THE PRINT STUDIO</p>
          <h1>
            A little paper.
            <br />A lot of possibility.
          </h1>
          <p>
            The complete Fry workbook, sized for real cubes. Make it yours,
            check the scale, and bring word-building to the table.
          </p>
        </div>
        <span className="print-status-pill">US Letter · 16 mm cube spaces</span>
      </header>
      <div className="print-workspace-grid">
        <aside
          className="print-control-panel no-print"
          aria-label="Book settings"
        >
          <h2>Make your workbook</h2>
          <label className="print-control-field">
            <span>Student or classroom</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Ms. Chen’s classroom"
              maxLength={52}
            />
          </label>
          <div className="print-controls-grid-mobile">
            <label className="print-control-field">
              <span>Your cube set</span>
              <select
                value={edition}
                onChange={(event) => setEdition(event.target.value as Edition)}
              >
                <option value="modern">{EDITION_LABELS.modern}</option>
                <option value="classic">{EDITION_LABELS.classic}</option>
              </select>
            </label>
            <label className="print-control-field">
              <span>Words to print</span>
              <select
                value={scope}
                onChange={(event) => {
                  setScope(
                    event.target.value === "all"
                      ? "all"
                      : Number(event.target.value),
                  );
                  setPreview(1);
                }}
              >
                <option value="all">Complete book · all 1,000 words</option>
                {Array.from({ length: 10 }, (_, index) => (
                  <option value={index + 1} key={index}>
                    Hundred {index + 1} · {hundredRange(index + 1)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="print-control-field">
            <span>Letter support</span>
            <select
              value={scaffold}
              onChange={(event) => setScaffold(event.target.value as Scaffold)}
            >
              <option value="blank">Blank cubes + required anchors</option>
              <option value="first">Guided first-letter hint</option>
              <option value="trace">Faint trace letters</option>
            </select>
            <small>Required anchor letters always stay visible.</small>
          </label>
          <label className="print-control-check">
            <input
              type="checkbox"
              checked={showWordBank}
              onChange={(event) => setShowWordBank(event.target.checked)}
            />{" "}
            Show a word bank on each page
          </label>
          <label className="print-control-check">
            <input
              type="checkbox"
              checked={showClues}
              onChange={(event) => setShowClues(event.target.checked)}
            />{" "}
            Show sentence clues
          </label>
          <div className="print-edition-note">
            <strong>
              {layout.words.length.toLocaleString()} words ·{" "}
              {layout.pages.length} pages
            </strong>
            <br />
            {practiceCount} practice pages, a mastery tracker, and reference
            pages. {layout.anchorWords.length}{" "}
            {layout.anchorWords.length === 1 ? "word uses" : "words use"} a
            printed anchor with this set.
          </div>
          <button
            type="button"
            className="print-primary-button"
            onClick={() => window.print()}
          >
            <PrintIcon />
            {scope === "all"
              ? "Print / Save Complete Book as PDF"
              : "Print / Save Chapter as PDF"}
          </button>
          <p className="print-control-footnote">
            In the print dialog: US Letter, 100% / Actual Size, no margins,
            headers and footers off. Print page 2 first and measure its ruler
            before printing the whole book.
          </p>
          <div className="print-control-divider" />
          <Link href="/worksheet" className="print-control-footnote">
            Just need a few words? Make a custom sheet →
          </Link>
        </aside>
        <div className="print-preview-area">
          <div className="print-preview-toolbar no-print">
            <button
              type="button"
              className="print-page-jump"
              onClick={() => setPreview(previewPage - 1)}
              disabled={previewPage <= 1}
              aria-label="Previous preview page"
            >
              ←
            </button>
            <select
              className="print-preview-selector"
              aria-label="Preview page"
              value={previewPage}
              onChange={(event) => setPreview(Number(event.target.value))}
            >
              {layout.pages.map((page) => (
                <option key={page.number} value={page.number}>
                  {page.number} / {layout.pages.length} · {page.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="print-page-jump"
              onClick={() => setPreview(previewPage + 1)}
              disabled={previewPage >= layout.pages.length}
              aria-label="Next preview page"
            >
              →
            </button>
          </div>
          <PaperStage>
            <BookDocument
              layout={layout}
              options={options}
              previewPage={previewPage}
            />
          </PaperStage>
          <p className="print-preview-note no-print">
            Preview page {previewPage} of {layout.pages.length}. Printing
            includes the entire selection.
            <br />
            The preview fits your screen; the printed cube spaces stay exactly
            16 mm.
          </p>
        </div>
      </div>
    </main>
  );
}

function PrintIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
      style={{ flex: "0 0 auto" }}
    >
      <path d="M7 8V3h10v5M7 17H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-3" />
      <path d="M7 14h10v7H7zM17 11h1" />
    </svg>
  );
}
