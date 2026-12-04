"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FRY_WORDS } from "@/data/fry1000";
import { EDITION_LABELS, solveWord, type Edition } from "@/lib/boggleSolver";
import { hundredRange, WORDS_PER_PAGE, type Scaffold } from "@/lib/bookLayout";
import {
  PaperStage,
  PrintPage,
  PrintWordRow,
} from "@/components/print/PrintPrimitives";
import { PageHeading, WordBank } from "@/components/print/BookDocument";
import "@/styles/print.css";

export default function WorksheetPage() {
  const [name, setName] = useState("");
  const [edition, setEdition] = useState<Edition>("modern");
  const [hundred, setHundred] = useState(1);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number[]>(
    FRY_WORDS.slice(0, WORDS_PER_PAGE).map((word) => word.rank),
  );
  const [scaffold, setScaffold] = useState<Scaffold>("blank");
  const [showClues, setShowClues] = useState(true);
  const [showWordBank, setShowWordBank] = useState(true);
  const [hintOverrides, setHintOverrides] = useState<Record<string, boolean>>(
    {},
  );
  const words = selected.map((rank) => FRY_WORDS[rank - 1]);
  const matches = useMemo(
    () =>
      FRY_WORDS.filter((word) =>
        query.trim()
          ? word.word.toLowerCase().includes(query.trim().toLowerCase()) ||
            String(word.rank) === query.trim().replace(/^#/, "")
          : hundred === 0 || word.hundred === hundred,
      ),
    [query, hundred],
  );
  const toggleWord = (rank: number) =>
    setSelected((current) =>
      current.includes(rank)
        ? current.filter((item) => item !== rank)
        : current.length < WORDS_PER_PAGE
          ? [...current, rank]
          : current,
    );
  const isHinted = (rank: number, index: number) =>
    hintOverrides[`${rank}:${index}`] ??
    (scaffold === "trace" || (scaffold === "first" && index === 0));
  const changeScaffold = (value: Scaffold) => {
    setScaffold(value);
    setHintOverrides({});
  };

  return (
    <main id="main-content" className="print-workspace">
      <header className="print-workspace-header no-print">
        <div>
          <p className="print-kicker">A WORKSHEET, YOUR WAY</p>
          <h1>
            Pick a few words.
            <br />
            Make them click.
          </h1>
          <p>
            Choose up to seven words, then tap any square in the preview to add
            or remove a letter hint. One page, ready for real cubes.
          </p>
        </div>
        <span className="print-status-pill">
          One sheet · made for your learner
        </span>
      </header>
      <div className="print-workspace-grid">
        <aside
          className="print-control-panel worksheet-control-panel no-print"
          aria-label="Worksheet settings"
        >
          <h2>Build your sheet</h2>
          <label className="print-control-field">
            <span>Student or classroom</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Name for this sheet"
              maxLength={52}
            />
          </label>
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
          <div className="print-control-divider" />
          <label className="print-control-field">
            <span>Browse a Fry hundred</span>
            <select
              value={hundred}
              onChange={(event) => {
                setHundred(Number(event.target.value));
                setQuery("");
              }}
            >
              <option value={0}>All 1,000 words</option>
              {Array.from({ length: 10 }, (_, index) => (
                <option value={index + 1} key={index}>
                  Hundred {index + 1} · {hundredRange(index + 1)}
                </option>
              ))}
            </select>
          </label>
          <label className="print-control-field">
            <span>Search all 1,000 words</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try different, quick, or #129"
            />
          </label>
          <div className="worksheet-selection">
            <div className="worksheet-selection-header">
              <strong aria-live="polite">
                {selected.length} / {WORDS_PER_PAGE} words selected
              </strong>
              <button
                type="button"
                onClick={() => {
                  setSelected([]);
                  setHintOverrides({});
                }}
                disabled={selected.length === 0}
              >
                Clear
              </button>
            </div>
            <div className="worksheet-selected-list">
              {words.map((word) => (
                <button
                  type="button"
                  className="selected-word-chip"
                  key={word.rank}
                  onClick={() => toggleWord(word.rank)}
                  aria-label={`Remove ${word.word}`}
                >
                  {word.word}
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
            <div className="worksheet-quick-actions">
              <button
                type="button"
                className="print-secondary-button"
                onClick={() => {
                  setSelected(
                    matches.slice(0, WORDS_PER_PAGE).map((word) => word.rank),
                  );
                  setHintOverrides({});
                }}
              >
                Use first 7 results
              </button>
            </div>
            <div
              className="word-selection-list"
              role="group"
              aria-label="Available Fry words"
            >
              {matches.length > 0 ? (
                matches.map((word) => (
                  <button
                    type="button"
                    key={word.rank}
                    className="word-selection-button"
                    aria-pressed={selected.includes(word.rank)}
                    disabled={
                      selected.length >= WORDS_PER_PAGE &&
                      !selected.includes(word.rank)
                    }
                    onClick={() => toggleWord(word.rank)}
                  >
                    <span>
                      <span className="word-rank">#{word.rank}</span>
                      {word.word}
                    </span>
                    <span aria-hidden="true">
                      {selected.includes(word.rank) ? "✓" : "+"}
                    </span>
                  </button>
                ))
              ) : (
                <p className="selection-empty">
                  No words match. Try a shorter spelling or a Fry rank.
                </p>
              )}
            </div>
          </div>
          <div className="print-control-divider" />
          <label className="print-control-field">
            <span>Start with</span>
            <select
              value={scaffold}
              onChange={(event) =>
                changeScaffold(event.target.value as Scaffold)
              }
            >
              <option value="blank">Blank cubes + anchors</option>
              <option value="first">First-letter hints</option>
              <option value="trace">Faint trace letters</option>
            </select>
            <small>
              Then tap individual preview squares to customise the hints.
            </small>
          </label>
          <label className="print-control-check">
            <input
              type="checkbox"
              checked={showClues}
              onChange={(event) => setShowClues(event.target.checked)}
            />{" "}
            Sentence clues
          </label>
          <label className="print-control-check">
            <input
              type="checkbox"
              checked={showWordBank}
              onChange={(event) => setShowWordBank(event.target.checked)}
            />{" "}
            Word bank
          </label>
          <div className="print-control-divider" />
          <button
            type="button"
            className="print-primary-button"
            onClick={() => window.print()}
            disabled={selected.length === 0}
          >
            Print / Save This Sheet as PDF
          </button>
          <p className="print-control-footnote">
            US Letter · 100% / Actual Size · no margins · headers and footers
            off. <Link href="/book">Use the book’s calibration page</Link> to
            check your printer.
          </p>
        </aside>
        <div className="print-preview-area">
          <div className="worksheet-preview-header no-print">
            <p>
              <strong>Tap a square to toggle its hint.</strong>
              <br />
              Shaded anchor tiles are always printed.
            </p>
            <button
              type="button"
              className="print-secondary-button"
              onClick={() => setHintOverrides({})}
            >
              Reset hints
            </button>
          </div>
          <PaperStage>
            <PrintPage
              number={1}
              total={1}
              label={`${edition === "modern" ? "Modern" : "Classic"} · custom word mat`}
            >
              <PageHeading
                eyebrow="MY OWN WORD WORKSHOP"
                title="Find it. Build it. Know it."
                detail={`Name: ${name || "__________________"}`}
              />
              {words.length > 0 ? (
                <>
                  <div className="print-worksheet-rows">
                    {words.map((entry) => {
                      const solution = solveWord(entry.word, edition);
                      return (
                        <PrintWordRow
                          key={entry.rank}
                          entry={entry}
                          edition={edition}
                          scaffold={scaffold}
                          showClues={showClues}
                          hintedSlots={
                            new Set(
                              solution.slots
                                .filter((slot) =>
                                  isHinted(entry.rank, slot.index),
                                )
                                .map((slot) => slot.index),
                            )
                          }
                          onHintToggle={(index) =>
                            setHintOverrides((current) => ({
                              ...current,
                              [`${entry.rank}:${index}`]: !isHinted(
                                entry.rank,
                                index,
                              ),
                            }))
                          }
                        />
                      );
                    })}
                  </div>
                  {showWordBank && <WordBank words={words} />}
                </>
              ) : (
                <div className="worksheet-empty-state">
                  <h3>Room for a few good words.</h3>
                  <p>
                    Choose up to seven words from the list.
                    <br />
                    Your personalised cube mat will appear here.
                  </p>
                </div>
              )}
              <p className="worksheet-print-note">
                One cube per square. Leave shaded anchors uncovered. Qu uses one
                cube; apostrophes use none. Clear the cubes between words. Each
                cube space measures 16 mm × 16 mm.
              </p>
            </PrintPage>
          </PaperStage>
          <p className="print-preview-note no-print">
            The on-screen preview is scaled to fit. Your printed sheet uses
            exact 16 mm cube spaces.
          </p>
        </div>
      </div>
    </main>
  );
}
