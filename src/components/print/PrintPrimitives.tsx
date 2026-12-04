"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { FryWord } from "@/data/fry1000";
import { solveWord, type Edition } from "@/lib/boggleSolver";
import { sentenceWithBlank, type Scaffold } from "@/lib/bookLayout";

export function PaperStage({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const update = () => setScale(Math.min(1, node.clientWidth / 816));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={container} className="paper-preview-container">
      <div
        className="paper-stage"
        style={
          {
            "--paper-scale": scale,
            height: `${1056 * scale}px`,
          } as CSSProperties
        }
      >
        {children}
      </div>
    </div>
  );
}

export function PrintPage({
  children,
  number,
  total,
  active = true,
  className = "",
  label = "Fry 1–1000",
}: {
  children: ReactNode;
  number: number;
  total?: number;
  active?: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <section
      className={`print-page ${className}`}
      data-preview={active ? "active" : "hidden"}
      data-page-number={number}
    >
      <div className="print-page-body">{children}</div>
      <footer className="print-page-footer">
        <span>
          BOGGLE BUILD <span className="footer-separator">/</span> {label}
        </span>
        <span>
          {number}
          {total ? ` / ${total}` : ""}
        </span>
      </footer>
    </section>
  );
}

/** SVG preserves fractional-millimetre outlines; Chromium snaps CSS borders to pixels. */
export function CubeOutline({
  anchor = false,
  square = false,
}: {
  anchor?: boolean;
  square?: boolean;
}) {
  return (
    <svg
      className="print-cube-outline"
      viewBox="0 0 160 160"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="1.5"
        y="1.5"
        width="157"
        height="157"
        rx={square ? 0 : 6}
        fill={anchor ? "#e2e6dc" : "none"}
        stroke={anchor ? "#4f584b" : "#5d665c"}
        strokeWidth="3"
      />
      {anchor && (
        <rect
          x="6"
          y="6"
          width="148"
          height="148"
          rx="2"
          fill="none"
          stroke="#4f584b"
          strokeWidth="1.4"
        />
      )}
    </svg>
  );
}

export function PrintCubeRow({
  word,
  edition,
  scaffold = "blank",
  hintedSlots,
  onHintToggle,
}: {
  word: string;
  edition: Edition;
  scaffold?: Scaffold;
  hintedSlots?: Set<number>;
  onHintToggle?: (index: number) => void;
}) {
  const solution = solveWord(word, edition);
  return (
    <div
      className="print-cube-row"
      role="group"
      aria-label={`${word}: ${solution.slots.length} cube positions`}
    >
      {solution.tokens.map((token, tokenIndex) => {
        if (token.type === "apostrophe")
          return (
            <span
              key={`divider-${tokenIndex}`}
              className="print-apostrophe"
              aria-label="Apostrophe, no cube"
            >
              ’
            </span>
          );
        const slot = solution.slots[token.slotIndex!];
        const hinted = hintedSlots
          ? hintedSlots.has(slot.index)
          : scaffold === "trace" || (scaffold === "first" && slot.index === 0);
        const visible = slot.isAnchor || hinted;
        const classes = `print-cube${slot.isAnchor ? " print-anchor" : ""}${visible && !slot.isAnchor && scaffold === "trace" ? " print-trace" : ""}${onHintToggle && !slot.isAnchor ? " print-cube-interactive" : ""}`;
        const content = (
          <>
            <CubeOutline anchor={slot.isAnchor} />
            <span className="print-cube-letter">
              {visible ? slot.letter : ""}
            </span>
            {slot.isAnchor && (
              <span className="print-anchor-label">ANCHOR</span>
            )}
          </>
        );
        if (onHintToggle && !slot.isAnchor)
          return (
            <button
              type="button"
              className={classes}
              key={tokenIndex}
              onClick={() => onHintToggle(slot.index)}
              aria-label={`${word}, position ${slot.index + 1}, ${slot.letter}: ${hinted ? "hide" : "show"} hint`}
              aria-pressed={hinted}
            >
              {content}
            </button>
          );
        return (
          <span
            className={classes}
            key={tokenIndex}
            aria-label={
              slot.isAnchor
                ? `Preprinted ${slot.letter} anchor, no cube`
                : visible
                  ? `${slot.letter} hint`
                  : "Empty cube position"
            }
          >
            {content}
          </span>
        );
      })}
    </div>
  );
}

export function PrintWordRow({
  entry,
  edition,
  scaffold,
  showClues,
  showAnswer = false,
  hintedSlots,
  onHintToggle,
}: {
  entry: FryWord;
  edition: Edition;
  scaffold: Scaffold;
  showClues: boolean;
  showAnswer?: boolean;
  hintedSlots?: Set<number>;
  onHintToggle?: (index: number) => void;
}) {
  const { anchorCount } = solveWord(entry.word, edition);
  return (
    <div className="print-word-row" data-rank={entry.rank}>
      <div className="print-word-meta">
        <strong className="print-rank">#{entry.rank}</strong>
        {showAnswer && (
          <strong className="print-word-answer">{entry.word}</strong>
        )}
        {showClues && (
          <span className="print-clue">{sentenceWithBlank(entry)}</span>
        )}
        {anchorCount > 0 && (
          <span className="print-anchor-badge">
            {anchorCount} given {anchorCount === 1 ? "tile" : "tiles"}
          </span>
        )}
      </div>
      <PrintCubeRow
        word={entry.word}
        edition={edition}
        scaffold={scaffold}
        hintedSlots={hintedSlots}
        onHintToggle={onHintToggle}
      />
      <div className="print-word-check">
        <span>
          Write it <span className="print-write-line" />
        </span>
        <span>
          <i className="print-checkbox" /> Built{" "}
          <i className="print-checkbox" /> Checked
        </span>
      </div>
    </div>
  );
}

export function CalibrationRuler() {
  return (
    <div
      className="calibration-ruler"
      aria-label="A ruler exactly 100 millimeters long"
    >
      <svg
        className="ruler-vector"
        viewBox="0 0 1000 90"
        aria-hidden="true"
        focusable="false"
      >
        <line
          x1="0"
          y1="0"
          x2="1000"
          y2="0"
          stroke="#263b27"
          strokeWidth="1.5"
        />
        {Array.from({ length: 21 }, (_, index) => (
          <g key={index}>
            <line
              x1={index * 50}
              y1="0"
              x2={index * 50}
              y2={index % 2 === 0 ? 50 : 30}
              stroke="#263b27"
              strokeWidth="1.5"
            />
            {index % 2 === 0 && (
              <text
                x={index * 50}
                y="80"
                textAnchor="middle"
                fontSize="18"
                fill="#263b27"
              >
                {index * 5}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="ruler-label">100 mm from the first line to the last</div>
    </div>
  );
}
