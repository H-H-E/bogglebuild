"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  Hand,
  Headphones,
  MonitorSmartphone,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { FRY_WORDS } from "@/data/fry1000";
import { useProgress } from "@/components/ProgressProvider";
import { MAX_BACKUP_BYTES } from "@/lib/progress";

const sampleTray = [
  "A",
  "B",
  "C",
  "F",
  "O",
  "U",
  "X",
  "Y",
  "I",
  "E",
  "S",
  "V",
  "T",
  "L",
  "Qu",
  "Z",
];

function DeskIllustration() {
  return (
    <div
      className="desk-illustration"
      aria-label="Illustration of GROW spelled with four wooden letter cubes"
    >
      <div className="desk-topline">
        <span className="tiny-label">
          <span className="live-dot" /> A LITTLE ROOM TO GROW
        </span>
        <Sparkles size={19} />
      </div>
      <div className="demo-word" aria-hidden="true">
        {"GROW".split("").map((letter, i) => (
          <span key={letter} className={`wood-cube hero-cube hero-cube-${i}`}>
            {letter}
            <small>{String(i + 1).padStart(2, "0")}</small>
          </span>
        ))}
      </div>
      <div className="desk-caption">
        <span className="handdrawn-arrow">↳</span> One cube. One letter. One
        little win.
      </div>
      <div className="mini-tray" aria-hidden="true">
        {sampleTray.map((letter, i) => (
          <span
            className={`mini-cube ${[2, 6, 9, 13].includes(i) ? "mini-cube-resting" : ""}`}
            key={i}
          >
            {letter}
          </span>
        ))}
      </div>
      <div className="desk-note">
        <span className="note-star">✳</span>
        <p>
          Big things start
          <br />
          <em>with little blocks.</em>
        </p>
      </div>
      <div className="desk-bottom">
        <span>16 cubes. Endless little discoveries.</span>
        <span className="round-stamp">
          FRY
          <br />
          <strong>1,000</strong>
        </span>
      </div>
    </div>
  );
}

export default function HomePage() {
  const {
    mastered,
    hydrated,
    storageError,
    markMastered,
    unmarkMastered,
    importProgress,
    exportProgress,
    resetProgress,
  } = useProgress();
  const [hundred, setHundred] = useState(1);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "todo" | "done">("all");
  const [backupMessage, setBackupMessage] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const masteredSet = useMemo(() => new Set(mastered), [mastered]);
  const nextWord =
    FRY_WORDS.find((word) => !masteredSet.has(word.rank)) ?? FRY_WORDS[0];
  const visible = FRY_WORDS.filter(
    (word) =>
      (!query.trim()
        ? word.hundred === hundred
        : word.word.toLowerCase().includes(query.toLowerCase().trim())) &&
      (filter === "all" ||
        (filter === "done"
          ? masteredSet.has(word.rank)
          : !masteredSet.has(word.rank))),
  );

  async function readBackup(file?: File) {
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES)
        throw new Error("This file is too large for a progress backup.");
      const added = importProgress(await file.text());
      setBackupMessage(
        `Backup imported. ${added} mastered ${added === 1 ? "word" : "words"} added; your existing progress was kept.`,
      );
    } catch (error) {
      setBackupMessage(
        error instanceof Error
          ? error.message
          : "The backup could not be read.",
      );
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <main id="main-content">
      <section className="home-hero page-shell">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-line" /> THE HANDS-ON WORD LAB
          </p>
          <h1>
            A thousand words.
            <br />
            One little <em>box.</em>
          </h1>
          <p className="hero-description">
            Turn a handful of cubes into a world of words. Build, hear, and
            discover all 1,000 Fry words, on the table or on your screen.
          </p>
          <div className="hero-actions">
            <Link href={`/play?rank=${nextWord.rank}`} className="button">
              {hydrated && mastered.length > 0
                ? "Keep building"
                : "Let’s build a word"}
              <ArrowRight size={19} />
            </Link>
            <Link className="button button-secondary" href="/book">
              <BookOpen size={18} />
              Print the workbook
            </Link>
          </div>
          <Link href="/play?mode=tablet" className="tablet-link">
            <MonitorSmartphone size={17} /> On an iPad? Open the touch board{" "}
            <ArrowUpRight size={15} />
          </Link>
          <div className="hero-facts">
            <span>
              <Check size={14} /> One real 16-cube set
            </span>
            <span>
              <Check size={14} /> No account needed
            </span>
            <span>
              <Check size={14} /> Go at your own pace
            </span>
          </div>
        </div>
        <DeskIllustration />
      </section>

      <section className="way-section page-shell" aria-labelledby="ways-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SAME LITTLE CUBES. YOUR WAY TO LEARN.</p>
            <h2 id="ways-title">From the screen to the kitchen table.</h2>
          </div>
          <p>A word lab that meets you where you are.</p>
        </div>
        <div className="ways-grid">
          <Link href="/play?mode=guided" className="way-card">
            <div className="way-icon green">
              <Hand size={25} />
            </div>
            <span className="card-number">01 / BUILD</span>
            <h3>Think with your hands.</h3>
            <p>
              Tap, drag, or type. Find the right faces on your 16 cubes and give
              every letter a place.
            </p>
            <span className="card-link">
              Open the word lab <ArrowUpRight size={18} />
            </span>
          </Link>
          <Link href="/play?mode=dictation" className="way-card">
            <div className="way-icon clay">
              <Headphones size={25} />
            </div>
            <span className="card-number">02 / LISTEN</span>
            <h3>Hear it. Then build it.</h3>
            <p>
              Listen to a word and a little clue. Take your time, sound it out,
              and build what you hear.
            </p>
            <span className="card-link">
              Try audio dictation <ArrowUpRight size={18} />
            </span>
          </Link>
          <Link href="/book" className="way-card">
            <div className="way-icon yellow">
              <BookOpen size={25} />
            </div>
            <span className="card-number">03 / MAKE IT REAL</span>
            <h3>A whole book of small wins.</h3>
            <p>
              Print true-to-size cube spaces. Add real blocks, a pencil, and a
              curious pair of hands.
            </p>
            <span className="card-link">
              Make your workbook <ArrowUpRight size={18} />
            </span>
          </Link>
        </div>
      </section>

      <section
        id="progress"
        className="progress-section page-shell"
        aria-labelledby="progress-title"
      >
        <div className="progress-header">
          <div>
            <p className="eyebrow">YOUR WORD GARDEN</p>
            <h2 id="progress-title">A little more, every day.</h2>
            <p>Pick a hundred. Build a word. Watch the little wins add up.</p>
          </div>
          <div className="progress-summary">
            <strong>
              {hydrated ? mastered.length.toLocaleString() : "0"}
              <span> / 1,000</span>
            </strong>
            <span>words you’ve marked mastered</span>
            <div
              className="mastery-bar"
              role="progressbar"
              aria-label="Fry words mastered"
              aria-valuemin={0}
              aria-valuemax={1000}
              aria-valuenow={mastered.length}
            >
              <span style={{ width: `${mastered.length / 10}%` }} />
            </div>
          </div>
        </div>
        {storageError && (
          <p className="notice warning" role="alert">
            {storageError}
          </p>
        )}
        <div className="hundred-grid">
          {Array.from({ length: 10 }, (_, i) => {
            const band = i + 1;
            const completed = mastered.filter(
              (rank) => rank > i * 100 && rank <= band * 100,
            ).length;
            return (
              <button
                className={`hundred-card ${hundred === band && !query ? "selected" : ""}`}
                key={band}
                onClick={() => {
                  setHundred(band);
                  setQuery("");
                }}
                aria-pressed={hundred === band && !query}
              >
                <span className="hundred-label">
                  HUNDRED {String(band).padStart(2, "0")}
                </span>
                <strong>
                  {i * 100 + 1}
                  <span>–</span>
                  {band * 100}
                </strong>
                <div className="hundred-meter">
                  <span style={{ width: `${completed}%` }} />
                </div>
                <span className="hundred-count">
                  {completed}/100 <ChevronRight size={14} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="word-library panel">
          <div className="library-toolbar">
            <div>
              <h3>
                {query.trim() ? "Across all 1,000 words" : `Hundred ${hundred}`}
              </h3>
              <p>
                Check a word after independent practice, or open it in the lab.
              </p>
            </div>
            <label className="search-field">
              <Search size={17} />
              <input
                aria-label="Search all Fry words"
                placeholder="Find a word…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <select
              aria-label="Filter words by mastery"
              className="field"
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as typeof filter)
              }
            >
              <option value="all">All words</option>
              <option value="todo">To practice</option>
              <option value="done">Mastered</option>
            </select>
          </div>
          <div className="word-library-grid">
            {visible.map((word) => (
              <div
                key={word.rank}
                className={`word-chip ${masteredSet.has(word.rank) ? "mastered" : ""}`}
              >
                <button
                  className="mastery-checkbox"
                  aria-label={`${masteredSet.has(word.rank) ? "Unmark" : "Mark"} ${word.word} as mastered`}
                  aria-pressed={masteredSet.has(word.rank)}
                  disabled={!hydrated}
                  onClick={() =>
                    masteredSet.has(word.rank)
                      ? unmarkMastered(word.rank)
                      : markMastered(word.rank)
                  }
                >
                  {masteredSet.has(word.rank) && <Check size={14} />}
                </button>
                <Link href={`/play?rank=${word.rank}`}>
                  <span>{word.word}</span>
                  <small>#{word.rank}</small>
                </Link>
              </div>
            ))}
          </div>
          {visible.length === 0 && (
            <div className="word-empty">
              No words here yet. Try a different search or mastery filter.
            </div>
          )}
          <div className="library-footer">
            <span>
              {visible.length} {visible.length === 1 ? "word" : "words"} shown
            </span>
            <Link href={`/play?hundred=${hundred}`} className="text-link">
              Practice hundred {hundred} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
        <div className="backup-panel">
          <div>
            <h3>Your progress, in your pocket.</h3>
            <p>
              Saved on this browser. Export a backup to move it to another
              device. Imports add to your progress.
            </p>
          </div>
          <div className="backup-actions">
            <button
              className="button button-secondary button-small"
              onClick={exportProgress}
              disabled={!hydrated}
            >
              <Download size={16} />
              Export backup
            </button>
            <button
              className="button button-secondary button-small"
              onClick={() => fileInput.current?.click()}
              disabled={!hydrated}
            >
              <Upload size={16} />
              Import backup
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              aria-label="Choose a progress backup"
              onChange={(event) => void readBackup(event.target.files?.[0])}
            />
          </div>
        </div>
        {backupMessage && (
          <p className="notice" role="status">
            {backupMessage}
          </p>
        )}
        <div className="reset-row">
          {resetOpen ? (
            <>
              <span>
                Clear all {mastered.length} mastered words on this browser?
              </span>
              <button
                className="text-button danger"
                onClick={() => {
                  resetProgress();
                  setResetOpen(false);
                  setBackupMessage("Progress cleared on this browser.");
                }}
              >
                Yes, clear progress
              </button>
              <button
                className="text-button"
                onClick={() => setResetOpen(false)}
              >
                Keep my progress
              </button>
            </>
          ) : (
            <button
              className="text-button muted"
              disabled={!hydrated || mastered.length === 0}
              onClick={() => setResetOpen(true)}
            >
              Start fresh on this device
            </button>
          )}
        </div>
      </section>

      <section className="anchor-story page-shell">
        <div className="anchor-demo" aria-hidden="true">
          <span className="story-tile">O</span>
          <span className="story-tile">F</span>
          <span className="story-tile anchor">
            F<small>ANCHOR</small>
          </span>
        </div>
        <div>
          <p className="eyebrow">A LITTLE HELP, RIGHT WHERE IT COUNTS</p>
          <h2>Every word has a way.</h2>
          <p>
            Some words need the same cube twice. A shaded anchor gives that
            letter a home, so one box of cubes can still build the whole list.
            Leave the anchor uncovered and build around it.
          </p>
          <Link href="/book" className="text-link">
            Meet your anchor tiles <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
