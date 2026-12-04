"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { FRY_WORDS, type FryWord } from "@/data/fry1000";
import {
  anchorExplanation,
  canCompleteWithAssignments,
  getCubes,
  solveWord,
  type Edition,
} from "@/lib/boggleSolver";
import { useProgress } from "@/components/ProgressProvider";
import "@/styles/play.css";

type LearningMode = "guided" | "dictation" | "physical";
type TrayAssist = "quick" | "discovery";
type DragState = {
  cubeId: number;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
  hoverIndex: number | null;
};

const HUNDRED_NAMES = [
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
];

const subscribeToBrowserCapability = () => () => {};
const speechSnapshot = () =>
  typeof window.speechSynthesis?.getVoices === "function" &&
  typeof window.speechSynthesis?.speak === "function" &&
  typeof window.speechSynthesis?.cancel === "function" &&
  typeof window.SpeechSynthesisUtterance === "function";
const serverSpeechSnapshot = () => null;
const calibrationKey = "bogglebuild:screen-cube-px";
function calibrationSnapshot() {
  try {
    const value = Number(localStorage.getItem(calibrationKey));
    if (Number.isFinite(value) && value >= 36 && value <= 140) return value;
  } catch {
    /* Use a session calibration when storage is unavailable. */
  }
  return 60.5;
}
function subscribeToCalibration(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === calibrationKey || event.key === null) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

function useScreenCalibration() {
  const storedValue = useSyncExternalStore(
    subscribeToCalibration,
    calibrationSnapshot,
    () => 60.5,
  );
  const [sessionValue, setSessionValue] = useState<number | null>(null);
  const update = useCallback((value: number) => {
    setSessionValue(value);
    try {
      localStorage.setItem(calibrationKey, String(value));
    } catch {
      /* The session value still works. */
    }
  }, []);
  return [sessionValue ?? storedValue, update] as const;
}

function SoundIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H3v6h3l5 4V5Z" strokeLinejoin="round" />
      <path
        d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"
        strokeLinecap="round"
      />
    </svg>
  );
}

function useSpeech() {
  const supported = useSyncExternalStore<boolean | null>(
    subscribeToBrowserCapability,
    speechSnapshot,
    serverSpeechSnapshot,
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [rate, setRate] = useState(0.85);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const available = speechSnapshot();
    if (!available) return;
    const synth = window.speechSynthesis;
    const updateVoices = () =>
      setVoices(
        synth
          .getVoices()
          .filter((voice) => /^en(?:-|_|$)/i.test(voice.lang))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
    updateVoices();
    synth.addEventListener?.("voiceschanged", updateVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", updateVoices);
      utteranceRef.current = null;
      synth.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    utteranceRef.current = null;
    if (
      typeof window !== "undefined" &&
      typeof window.speechSynthesis?.cancel === "function"
    )
      window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (word: FryWord) => {
      if (!speechSnapshot()) {
        setError(
          "Speech is not available in this browser. Use Guided Build, or ask someone to read the word aloud.",
        );
        return;
      }
      stop();
      setError("");
      const utterance = new SpeechSynthesisUtterance(
        `Spell the word ${word.word}. ${word.clue} The word is ${word.word}.`,
      );
      utterance.lang = "en-CA";
      utterance.rate = rate;
      const voice = voices.find((item) => item.voiceURI === voiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
      utteranceRef.current = utterance;
      utterance.onstart = () => {
        if (utteranceRef.current === utterance) setSpeaking(true);
      };
      utterance.onend = () => {
        if (utteranceRef.current === utterance) setSpeaking(false);
      };
      utterance.onerror = (event) => {
        if (utteranceRef.current !== utterance) return;
        setSpeaking(false);
        if (event.error !== "canceled" && event.error !== "interrupted")
          setError(
            "The browser could not play this voice. Try another voice or switch to Guided Build.",
          );
      };
      window.speechSynthesis.speak(utterance);
    },
    [rate, stop, voiceURI, voices],
  );

  return {
    supported,
    voices,
    voiceURI,
    setVoiceURI,
    rate,
    setRate,
    speaking,
    error,
    speak,
    stop,
  };
}

export function PlayExperience() {
  const params = useSearchParams();
  const queryRank = Number(params.get("rank"));
  const queryHundred = Number(params.get("hundred"));
  const initialRank =
    Number.isInteger(queryRank) && queryRank >= 1 && queryRank <= 1000
      ? queryRank
      : Number.isInteger(queryHundred) &&
          queryHundred >= 1 &&
          queryHundred <= 10
        ? (queryHundred - 1) * 100 + 1
        : 1;
  const queryMode = params.get("mode");
  const initialMode: LearningMode =
    queryMode === "dictation" || queryMode === "physical"
      ? queryMode
      : "guided";
  const [rank, setRank] = useState(initialRank);
  const [hundred, setHundred] = useState(String(Math.ceil(initialRank / 100)));
  const [mode, setMode] = useState<LearningMode>(initialMode);
  const [edition, setEdition] = useState<Edition>(
    params.get("edition") === "classic" ? "classic" : "modern",
  );
  const [assist, setAssist] = useState<TrayAssist>("quick");
  const [tablet, setTablet] = useState(
    queryMode === "tablet" || params.get("tablet") === "1",
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [screenMat, setScreenMat] = useState(false);
  const [screenCubePx, setScreenCubePx] = useScreenCalibration();
  const [finished, setFinished] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState("");
  const [jumpRank, setJumpRank] = useState("");
  const [jumpError, setJumpError] = useState("");
  const shellRef = useRef<HTMLElement>(null);
  const speech = useSpeech();
  const { mastered, hydrated, storageError } = useProgress();
  const queue = useMemo(
    () =>
      hundred === "all"
        ? FRY_WORDS
        : FRY_WORDS.filter((word) => word.hundred === Number(hundred)),
    [hundred],
  );
  const word = FRY_WORDS[rank - 1];
  const position = queue.findIndex((item) => item.rank === rank);
  const masteredSet = useMemo(() => new Set(mastered), [mastered]);
  const setMastered = queue.filter((item) => masteredSet.has(item.rank)).length;

  useEffect(() => {
    const updateFullscreen = () =>
      setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  function chooseHundred(value: string) {
    speech.stop();
    setHundred(value);
    setRank(value === "all" ? 1 : (Number(value) - 1) * 100 + 1);
    setFinished(false);
  }

  function nextWord() {
    speech.stop();
    if (position >= queue.length - 1) setFinished(true);
    else setRank(queue[position + 1].rank);
  }

  async function toggleFullscreen() {
    setFullscreenNotice("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (shellRef.current?.requestFullscreen)
        await shellRef.current.requestFullscreen();
      else
        setFullscreenNotice(
          "This browser does not support fullscreen. On iPad, use Share → Add to Home Screen for a roomier board.",
        );
    } catch {
      setFullscreenNotice(
        "Fullscreen is unavailable here. On iPad, use Share → Add to Home Screen, or hide the browser controls.",
      );
    }
  }

  return (
    <main
      id="main-content"
      ref={shellRef}
      className={`page-shell play-experience ${tablet ? "tablet-tabletop" : ""}`}
    >
      <header className="play-page-heading">
        <div>
          <p className="eyebrow">The learning studio</p>
          <h1>
            Little cubes. <span>Big discoveries.</span>
          </h1>
          <p>One word at a time, with all sixteen cubes on your side.</p>
        </div>
        <div className="tabletop-tools">
          <button
            className={`tabletop-switch ${tablet ? "is-on" : ""}`}
            type="button"
            aria-pressed={tablet}
            onClick={() => setTablet(!tablet)}
          >
            <span aria-hidden="true">▦</span> Tablet tabletop
          </button>
          {tablet && (
            <button
              className="fullscreen-button"
              type="button"
              onClick={toggleFullscreen}
            >
              {fullscreen ? "Exit fullscreen" : "Fullscreen"}
              <span aria-hidden="true">⛶</span>
            </button>
          )}
        </div>
      </header>
      {fullscreenNotice && (
        <p className="game-notice" role="status">
          {fullscreenNotice}
        </p>
      )}
      {storageError && (
        <p className="game-notice" role="status">
          {storageError} You can still practice; export a backup from your
          progress dashboard.
        </p>
      )}

      <section className="play-settings" aria-label="Practice settings">
        {tablet && (
          <button
            type="button"
            className="tabletop-settings-toggle"
            aria-expanded={settingsOpen}
            aria-controls="practice-settings-panel"
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <strong>Practice settings</strong>
            <span>
              {mode === "dictation"
                ? "Listen & spell"
                : mode === "physical"
                  ? "Real cubes"
                  : "Guided build"}{" "}
              · {edition === "modern" ? "Modern" : "Classic"} cubes
            </span>
            <span aria-hidden="true">{settingsOpen ? "−" : "+"}</span>
          </button>
        )}
        <div id="practice-settings-panel" hidden={tablet && !settingsOpen}>
          <div
            className="learning-modes"
            role="group"
            aria-label="Learning mode"
          >
            <button
              type="button"
              aria-pressed={mode === "guided"}
              onClick={() => {
                speech.stop();
                setMode("guided");
              }}
            >
              <span aria-hidden="true">Aa</span> Guided build
            </button>
            <button
              type="button"
              aria-pressed={mode === "dictation"}
              onClick={() => {
                speech.stop();
                setMode("dictation");
              }}
            >
              <SoundIcon /> Listen & spell
            </button>
            <button
              type="button"
              aria-pressed={mode === "physical"}
              onClick={() => {
                speech.stop();
                setMode("physical");
              }}
            >
              <span aria-hidden="true">▧</span> Real cubes
            </button>
          </div>
          <div className="play-setting-fields">
            <label>
              Practice set
              <select
                className="field"
                value={hundred}
                onChange={(event) => chooseHundred(event.target.value)}
              >
                {HUNDRED_NAMES.map((name, index) => (
                  <option key={name} value={index + 1}>
                    {name} hundred · {index * 100 + 1}–{(index + 1) * 100}
                  </option>
                ))}
                <option value="all">All 1,000 words</option>
              </select>
            </label>
            <label>
              Cube edition
              <select
                className="field"
                value={edition}
                onChange={(event) => {
                  speech.stop();
                  setEdition(event.target.value as Edition);
                }}
              >
                <option value="modern">Modern · 1987 onward</option>
                <option value="classic">Classic · 1972–1986</option>
              </select>
            </label>
            {mode !== "physical" ? (
              <label>
                Tray assist
                <select
                  className="field"
                  value={assist}
                  onChange={(event) =>
                    setAssist(event.target.value as TrayAssist)
                  }
                >
                  <option value="quick">Quick-build · auto-turn faces</option>
                  <option value="discovery">Discovery · turn your cubes</option>
                </select>
              </label>
            ) : (
              <label className="screen-mat-toggle">
                <input
                  type="checkbox"
                  checked={screenMat}
                  onChange={(event) => setScreenMat(event.target.checked)}
                />
                <span>
                  Place real cubes on the screen
                  <small>Calibrate the mat below first.</small>
                </span>
              </label>
            )}
          </div>
        </div>
        <div className="set-progress">
          <span>
            {hydrated ? setMastered : 0} of {queue.length} mastered in this set
          </span>
          <progress
            max={queue.length}
            value={hydrated ? setMastered : 0}
            aria-label="Mastered words in this practice set"
          />
          <span>
            {position + 1} / {queue.length}
          </span>
        </div>
      </section>

      {mode === "physical" && screenMat && (
        <ScreenCalibration value={screenCubePx} onChange={setScreenCubePx} />
      )}

      {finished ? (
        <section
          className="chapter-finish"
          aria-labelledby="set-complete-heading"
        >
          <div className="finish-seal" aria-hidden="true">
            ✓
          </div>
          <p className="eyebrow">A good place to pause</p>
          <h2 id="set-complete-heading">You reached the end of this set.</h2>
          <p>
            You have mastered{" "}
            <strong>
              {setMastered} of {queue.length}
            </strong>{" "}
            words here. Every small practice counts.
          </p>
          <div className="round-actions">
            <button
              className="button"
              onClick={() => {
                setRank(queue[0].rank);
                setFinished(false);
              }}
            >
              Practice this set again
            </button>
            {hundred !== "all" && Number(hundred) < 10 && (
              <button
                className="button button-secondary"
                onClick={() => chooseHundred(String(Number(hundred) + 1))}
              >
                Next hundred →
              </button>
            )}
            <Link className="button button-secondary" href="/">
              View my progress
            </Link>
          </div>
        </section>
      ) : (
        <GameRound
          key={`${rank}-${edition}-${mode}`}
          word={word}
          edition={edition}
          mode={mode}
          assist={assist}
          tablet={tablet}
          screenMat={screenMat}
          screenCubePx={screenCubePx}
          isMastered={masteredSet.has(rank)}
          speech={speech}
          onNext={nextWord}
          onPrevious={
            position > 0
              ? () => {
                  speech.stop();
                  setRank(queue[position - 1].rank);
                }
              : undefined
          }
          isLast={position === queue.length - 1}
          onUseGuided={() => {
            speech.stop();
            setMode("guided");
          }}
        />
      )}

      <details className="practice-help">
        <summary>Teacher tools & a few useful things to know</summary>
        <div className="practice-help-content">
          <p>
            These are spelling mats: cubes line up to make a word. They do not
            need to touch on a traditional Boggle grid. Each cube can supply
            only one letter at a time, and <strong>Qu</strong> shares a single
            square. Apostrophes sit between cubes.
          </p>
          <p>
            A shaded <strong>anchor</strong> is already supplied. Leave that
            square alone and build around it. Keyboard: type the letters, use
            Backspace to return a cube, and Enter to check. Type Q for the Qu
            cube; typing the following U is optional. You may type supplied
            anchor letters or skip them. Keyboard input finds and turns a
            suitable cube in either tray mode.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const nextRank = Number(jumpRank);
              if (
                !Number.isInteger(nextRank) ||
                nextRank < 1 ||
                nextRank > 1000
              ) {
                setJumpError("Enter a Fry rank from 1 to 1,000.");
                return;
              }
              setJumpError("");
              speech.stop();
              setHundred(String(Math.ceil(nextRank / 100)));
              setRank(nextRank);
              setFinished(false);
            }}
          >
            <label htmlFor="jump-rank">Jump to a Fry rank</label>
            <div className="jump-rank-controls">
              <input
                className="field"
                id="jump-rank"
                type="number"
                min="1"
                max="1000"
                value={jumpRank}
                placeholder="1–1000"
                onChange={(event) => setJumpRank(event.target.value)}
              />
              <button className="button button-secondary" type="submit">
                Go to word
              </button>
            </div>
            {jumpError && (
              <p className="game-notice" role="alert">
                {jumpError}
              </p>
            )}
          </form>
          <p>
            <Link href="/book">Print the complete workbook</Link> or{" "}
            <Link href="/worksheet">make a custom practice sheet</Link>.
          </p>
        </div>
      </details>
    </main>
  );
}

function ScreenCalibration({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <details className="screen-calibration" open>
      <summary>Match the screen to your real cube</summary>
      <div className="calibration-body">
        <div className="calibration-box-wrap">
          <div
            className="screen-test-square"
            style={{ width: value, height: value }}
            aria-label="Adjustable cube calibration square"
          >
            16 mm
          </div>
          <span>Match the outer edges.</span>
        </div>
        <div className="calibration-controls">
          <p>
            Hold a cube against this square and adjust until they match. Screen
            millimeters vary between devices. Check again after zooming,
            rotating, or switching displays.
          </p>
          <label htmlFor="screen-cube-scale">
            Cube size <output>{value.toFixed(1)} screen pixels</output>
          </label>
          <input
            id="screen-cube-scale"
            type="range"
            min="36"
            max="140"
            step="0.1"
            value={value}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <p className="calibration-tip">
            Set browser zoom to 100%. Place cubes gently; an on-screen mat does
            not detect or grade physical blocks.
          </p>
        </div>
      </div>
      <div className="screen-ruler-scroll">
        <div
          className="screen-calibration-ruler"
          style={{ width: value * 6.25 }}
          aria-label="100 millimeter calibration ruler after matching a 16 millimeter cube"
        >
          {Array.from({ length: 11 }, (_, index) => (
            <span key={index} style={{ left: `${index * 10}%` }}>
              {index === 10 ? "100 mm" : index * 10}
            </span>
          ))}
        </div>
      </div>
    </details>
  );
}

type RoundProps = {
  word: FryWord;
  edition: Edition;
  mode: LearningMode;
  assist: TrayAssist;
  tablet: boolean;
  screenMat: boolean;
  screenCubePx: number;
  isMastered: boolean;
  speech: ReturnType<typeof useSpeech>;
  onNext: () => void;
  onPrevious?: () => void;
  isLast: boolean;
  onUseGuided: () => void;
};

function GameRound({
  word,
  edition,
  mode,
  assist,
  tablet,
  screenMat,
  screenCubePx,
  isMastered,
  speech,
  onNext,
  onPrevious,
  isLast,
  onUseGuided,
}: RoundProps) {
  const solution = useMemo(
    () => solveWord(word.word, edition),
    [word.word, edition],
  );
  const cubes = useMemo(() => getCubes(edition), [edition]);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [faces, setFaces] = useState<Record<number, number>>(() =>
    Object.fromEntries(
      cubes.map((cube) => [cube.id, (word.rank * 7 + cube.id * 3) % 6]),
    ),
  );
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [solved, setSolved] = useState(false);
  const [physicalChecked, setPhysicalChecked] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const placementOrder = useRef<number[]>([]);
  const ignoreNextU = useRef(false);
  const optionalAnchors = useRef(
    solution.slots
      .slice(
        0,
        solution.slots.findIndex((slot) => !slot.isAnchor),
      )
      .map((slot) => slot.letter),
  );
  const { markMastered } = useProgress();
  const usedCubes = useMemo(() => new Set(Object.values(placed)), [placed]);
  const remaining = solution.slots.filter(
    (slot) => !slot.isAnchor && placed[slot.index] === undefined,
  );
  const activeSlot =
    selectedSlot !== null &&
    remaining.some((slot) => slot.index === selectedSlot)
      ? selectedSlot
      : (remaining[0]?.index ?? null);
  const revealWord = mode !== "dictation" || solved;
  const explanation = anchorExplanation(word.word, edition);
  const placementCount = Object.keys(placed).length;
  const neededCount = solution.slots.length - solution.anchorCount;
  const realScreen = mode === "physical" && screenMat;

  useEffect(() => {
    if (mode === "physical" || activeSlot === null) return;
    const container = boardRef.current?.parentElement;
    const square = boardRef.current?.querySelector<HTMLElement>(
      `[data-slot-index="${activeSlot}"]`,
    );
    if (!container || !square) return;
    const viewport = container.getBoundingClientRect();
    const bounds = square.getBoundingClientRect();
    const inset = 7;
    const delta =
      bounds.left < viewport.left + inset
        ? bounds.left - viewport.left - inset
        : bounds.right > viewport.right - inset
          ? bounds.right - viewport.right + inset
          : 0;
    if (delta)
      container.scrollBy({
        left: delta,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
  }, [activeSlot, mode, tablet]);

  const placeCube = useCallback(
    (
      cubeId: number,
      requestedSlot?: number | null,
      turnAutomatically = false,
    ): boolean => {
      if (solved || mode === "physical") return false;
      const slotIndex = requestedSlot ?? activeSlot;
      if (slotIndex === null) {
        setFeedback("Your cubes are in place. Check your word!");
        return false;
      }
      const slot = solution.slots.find((item) => item.index === slotIndex);
      if (!slot || slot.isAnchor) {
        setFeedback(
          "That shaded anchor is already supplied. Choose an empty square.",
        );
        return false;
      }
      if (placed[slotIndex] !== undefined) {
        setFeedback("Return the cube in that square before choosing another.");
        return false;
      }
      if (usedCubes.has(cubeId)) {
        setFeedback(
          "That cube is already in your word. Each cube can be used once.",
        );
        return false;
      }
      const cube = cubes[cubeId];
      if (!cube?.faces.includes(slot.letter)) {
        setFeedback("Try a different cube for this square.");
        return false;
      }
      if (
        assist === "discovery" &&
        !turnAutomatically &&
        cube.faces[faces[cubeId]] !== slot.letter
      ) {
        setFeedback("Turn this cube to another face, or try a different cube.");
        return false;
      }
      const next = { ...placed, [slotIndex]: cubeId };
      if (!canCompleteWithAssignments(solution, next)) {
        setFeedback(
          "Save that cube for a later letter. Another cube will work here.",
        );
        return false;
      }
      setFaces((current) => ({
        ...current,
        [cubeId]: cube.faces.indexOf(slot.letter),
      }));
      setPlaced(next);
      placementOrder.current.push(slotIndex);
      const nextAnchors: string[] = [];
      for (const following of solution.slots.slice(slotIndex + 1)) {
        if (!following.isAnchor) break;
        nextAnchors.push(following.letter);
      }
      optionalAnchors.current = nextAnchors;
      setSelectedSlot(null);
      setFeedback(
        Object.keys(next).length === neededCount
          ? "All your cubes are in place. Ready to check?"
          : "Cube placed. Keep building!",
      );
      return true;
    },
    [
      activeSlot,
      assist,
      cubes,
      faces,
      mode,
      neededCount,
      placed,
      solution,
      solved,
      usedCubes,
    ],
  );

  const checkBuild = useCallback(() => {
    if (mode === "physical") {
      setPhysicalChecked(true);
      return;
    }
    if (placementCount !== neededCount) {
      setFeedback("Fill the empty squares before you check.");
      return;
    }
    if (!canCompleteWithAssignments(solution, placed)) {
      setFeedback("Something needs another look. Return a cube and try again.");
      return;
    }
    setSolved(true);
    markMastered(word.rank);
    setFeedback(`You built ${word.word}! This word is marked as mastered.`);
  }, [markMastered, mode, neededCount, placed, placementCount, solution, word]);

  const returnLastCube = useCallback(() => {
    if (solved || mode === "physical") return;
    const lastSlot = placementOrder.current.pop();
    if (lastSlot === undefined) return;
    setPlaced((current) => {
      const next = { ...current };
      delete next[lastSlot];
      return next;
    });
    setSelectedSlot(lastSlot);
    setFeedback("Cube returned to the tray.");
    ignoreNextU.current = false;
    optionalAnchors.current = [];
  }, [mode, solved]);

  useEffect(() => {
    if (mode === "physical") return;
    const keydown = (event: KeyboardEvent) => {
      const element = event.target as HTMLElement | null;
      if (
        element?.closest("input, select, textarea, [contenteditable=true]") ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.isComposing
      )
        return;
      if (event.key === "Backspace") {
        event.preventDefault();
        returnLastCube();
        return;
      }
      if (event.key === "Enter" && !element?.closest("button, a, summary")) {
        event.preventDefault();
        if (!solved) checkBuild();
        return;
      }
      if (solved || !/^[a-z]$/i.test(event.key)) return;
      event.preventDefault();
      const letter =
        event.key.toLowerCase() === "q" ? "Qu" : event.key.toUpperCase();
      if (letter === "U" && ignoreNextU.current) {
        ignoreNextU.current = false;
        return;
      }
      ignoreNextU.current = false;
      if (
        optionalAnchors.current[0] === letter &&
        (activeSlot === null || solution.slots[activeSlot].letter !== letter)
      ) {
        optionalAnchors.current.shift();
        return;
      }
      optionalAnchors.current = [];
      if (activeSlot === null) {
        setFeedback("Ready to check your word!");
        return;
      }
      if (solution.slots[activeSlot].letter !== letter) {
        setFeedback(
          "That letter does not fit this square. Try again or listen once more.",
        );
        return;
      }
      const cube = cubes.find(
        (item) =>
          !usedCubes.has(item.id) &&
          item.faces.includes(letter) &&
          canCompleteWithAssignments(solution, {
            ...placed,
            [activeSlot]: item.id,
          }),
      );
      if (!cube) {
        setFeedback("Return a cube and try another arrangement.");
        return;
      }
      if (placeCube(cube.id, activeSlot, true) && letter === "Qu")
        ignoreNextU.current = true;
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [
    activeSlot,
    checkBuild,
    cubes,
    mode,
    placeCube,
    placed,
    returnLastCube,
    solution,
    solved,
    usedCubes,
  ]);

  function targetAt(x: number, y: number): number | null {
    const element = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-slot-index]");
    return element && boardRef.current?.contains(element)
      ? Number(element.dataset.slotIndex)
      : null;
  }

  function pointerDown(event: PointerEvent<HTMLButtonElement>, cubeId: number) {
    if (event.button !== 0 || usedCubes.has(cubeId) || solved) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const state: DragState = {
      cubeId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      hoverIndex: null,
    };
    dragRef.current = state;
    setDrag(state);
  }

  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const moved =
      current.moved ||
      Math.hypot(
        event.clientX - current.startX,
        event.clientY - current.startY,
      ) > 8;
    const next = {
      ...current,
      x: event.clientX,
      y: event.clientY,
      moved,
      hoverIndex: moved ? targetAt(event.clientX, event.clientY) : null,
    };
    dragRef.current = next;
    setDrag(next);
  }

  function pointerUp(event: PointerEvent<HTMLButtonElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDrag(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (!current.moved) placeCube(current.cubeId);
    else {
      const slotIndex = targetAt(event.clientX, event.clientY);
      if (slotIndex === null)
        setFeedback("Drop the cube on an empty square, or tap it to place it.");
      else placeCube(current.cubeId, slotIndex);
    }
  }

  const boardStyle: CSSProperties = realScreen
    ? ({
        "--screen-cube-size": `${screenCubePx}px`,
        "--screen-cube-gap": `${(screenCubePx * 2.2) / 16}px`,
      } as CSSProperties)
    : {};

  return (
    <div
      className={`game-workspace ${mode === "physical" ? "physical-workspace" : ""}`}
    >
      <section
        className={`round-card ${solved ? "round-solved" : ""}`}
        aria-labelledby="round-heading"
      >
        <div className="round-meta">
          <span className="word-rank">
            Fry #{String(word.rank).padStart(3, "0")}{" "}
            <span>· {HUNDRED_NAMES[word.hundred - 1]} hundred</span>
          </span>
          {isMastered && <span className="mastered-tag">✓ Mastered</span>}
        </div>
        <div className="word-prompt">
          <div>
            <p className="eyebrow">
              {mode === "physical"
                ? "Your desk. Your cubes."
                : mode === "dictation" && !solved
                  ? "Listen carefully. You’ve got this."
                  : solved
                    ? "A word well built"
                    : "Today’s little building project"}
            </p>
            <h2
              id="round-heading"
              className={revealWord ? "target-word" : "dictation-heading"}
            >
              {revealWord ? word.word : "What did you hear?"}
            </h2>
            <p className="word-clue">
              {revealWord
                ? word.clue
                : "Listen to the word and its sentence, then build it below."}
            </p>
          </div>
          <button
            className="listen-button"
            type="button"
            disabled={speech.supported === false}
            onClick={() =>
              speech.speaking ? speech.stop() : speech.speak(word)
            }
          >
            <SoundIcon />
            <span>{speech.speaking ? "Stop audio" : "Listen"}</span>
          </button>
        </div>
        {speech.supported === false && (
          <p className="game-notice" role="status">
            This browser cannot read words aloud.{" "}
            {mode === "dictation" ? (
              <button className="text-action" onClick={onUseGuided}>
                Switch to Guided Build
              </button>
            ) : (
              "Ask someone to read the sentence, or use the visible word."
            )}
          </p>
        )}
        {speech.error && (
          <p className="game-notice" role="status">
            {speech.error}
          </p>
        )}
        <details className="voice-settings">
          <summary>Voice & reading speed</summary>
          <div>
            <label>
              Voice
              <select
                className="field"
                value={speech.voiceURI}
                onChange={(event) => speech.setVoiceURI(event.target.value)}
              >
                <option value="">Browser default English voice</option>
                {speech.voices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reading speed
              <select
                className="field"
                value={speech.rate}
                onChange={(event) => speech.setRate(Number(event.target.value))}
              >
                <option value="0.7">Slow</option>
                <option value="0.85">Gentle</option>
                <option value="1">Natural</option>
              </select>
            </label>
          </div>
        </details>

        <div
          className={`build-board ${realScreen ? "physical-screen-board" : ""}`}
          style={boardStyle}
        >
          <div className="board-label">
            <span>
              {mode === "physical"
                ? screenMat
                  ? "Your calibrated screen mat"
                  : "Build this on your desk"
                : "Your word mat"}
            </span>
            <span>
              {mode === "physical"
                ? `${neededCount} real cubes${solution.anchorCount ? ` + ${solution.anchorCount} anchor` : ""}`
                : `${placementCount} / ${neededCount} cubes placed`}
            </span>
          </div>
          <div
            className="build-line-scroll"
            tabIndex={0}
            aria-label="Word mat; scroll horizontally if needed"
          >
            <div
              ref={boardRef}
              className="build-line"
              role="group"
              aria-label={
                mode === "dictation" && !solved
                  ? "Blank spelling squares"
                  : `Build ${word.word}`
              }
            >
              {solution.tokens.map((token, tokenIndex) => {
                if (token.type === "apostrophe")
                  return (
                    <span
                      key={`apostrophe-${tokenIndex}`}
                      className="word-apostrophe"
                      aria-label="apostrophe"
                    >
                      ’
                    </span>
                  );
                const slot = solution.slots[token.slotIndex!];
                const cubeId = placed[slot.index];
                const hasCube = cubeId !== undefined;
                const showLetter = slot.isAnchor || hasCube || physicalChecked;
                const classes = `cube-slot ${slot.isAnchor ? "anchor-slot" : ""} ${hasCube || physicalChecked ? "filled-slot" : ""} ${mode !== "physical" && slot.index === activeSlot && !solved ? "active-slot" : ""} ${drag?.moved && drag.hoverIndex === slot.index ? "drop-hover" : ""}`;
                const content = (
                  <>
                    <span className="slot-letter">
                      {showLetter ? slot.letter : ""}
                    </span>
                    {slot.isAnchor ? (
                      <span className="slot-caption">anchor</span>
                    ) : (
                      <span className="slot-caption">
                        {hasCube
                          ? `cube ${String(cubeId + 1).padStart(2, "0")}`
                          : slot.index + 1}
                      </span>
                    )}
                  </>
                );
                if (mode === "physical" || slot.isAnchor)
                  return (
                    <div
                      key={slot.index}
                      data-slot-index={slot.index}
                      className={classes}
                      aria-label={
                        slot.isAnchor
                          ? `Anchor ${slot.letter}, no cube needed`
                          : physicalChecked
                            ? `Square ${slot.index + 1}: ${slot.letter}`
                            : `Square ${slot.index + 1}`
                      }
                    >
                      {content}
                    </div>
                  );
                return (
                  <button
                    key={slot.index}
                    type="button"
                    data-slot-index={slot.index}
                    className={classes}
                    disabled={solved}
                    aria-label={
                      hasCube
                        ? `Return ${slot.letter} cube from square ${slot.index + 1}`
                        : `Choose square ${slot.index + 1}`
                    }
                    aria-pressed={slot.index === activeSlot}
                    onClick={() => {
                      if (hasCube) {
                        placementOrder.current = placementOrder.current.filter(
                          (index) => index !== slot.index,
                        );
                        ignoreNextU.current = false;
                        optionalAnchors.current = [];
                        setPlaced((current) => {
                          const next = { ...current };
                          delete next[slot.index];
                          return next;
                        });
                        setFeedback("Cube returned to the tray.");
                      }
                      setSelectedSlot(slot.index);
                    }}
                  >
                    {content}
                  </button>
                );
              })}
            </div>
          </div>
          {explanation && (
            <p className="anchor-note">
              <span className="anchor-mini" aria-hidden="true">
                {solution.slots.find((slot) => slot.isAnchor)?.letter}
              </span>
              <span>
                <strong>A little help from an anchor.</strong> {explanation}
              </span>
            </p>
          )}
          {solution.tokens.some((token) => token.text === "Qu") && (
            <p className="mat-tip">
              Qu uses one cube and one square. On your keyboard, type Q; the
              following U is optional.
            </p>
          )}
        </div>

        <div
          className={`round-feedback ${solved ? "success-feedback" : ""}`}
          role="status"
          aria-live="polite"
        >
          {feedback ||
            (mode === "physical"
              ? "Build with your real cubes, then check your spelling together."
              : tablet
                ? "Drag a cube to a square, or tap a square and then a cube."
                : "Tap a cube or type a letter. Tap a placed cube to return it.")}
        </div>
        {mode === "physical" && physicalChecked ? (
          <div className="physical-check">
            <h3>Does your build match?</h3>
            <p>
              Compare every letter with the mat above. Each real cube is used
              once; shaded anchors are supplied for you.
            </p>
            <div className="round-actions">
              <button
                className="button"
                type="button"
                onClick={() => {
                  markMastered(word.rank);
                  onNext();
                }}
              >
                It matches! {isLast ? "Finish set" : "Next word"} →
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setPhysicalChecked(false)}
              >
                Let me try again
              </button>
            </div>
          </div>
        ) : (
          <div className="round-actions">
            <button
              className="button"
              type="button"
              onClick={solved ? onNext : checkBuild}
            >
              {solved
                ? isLast
                  ? "Finish set →"
                  : "Next word →"
                : mode === "physical"
                  ? "Check my build"
                  : "Check word"}
            </button>
            {!solved && mode !== "physical" && (
              <button
                className="button button-secondary"
                type="button"
                disabled={!placementCount}
                onClick={returnLastCube}
              >
                Return last cube
              </button>
            )}
            {!solved && (
              <button className="skip-word" type="button" onClick={onNext}>
                {isLast ? "Finish for now" : "Skip for now"} →
              </button>
            )}
          </div>
        )}
        {onPrevious && (
          <button className="previous-word" type="button" onClick={onPrevious}>
            ← Previous word
          </button>
        )}
      </section>

      {mode !== "physical" && (
        <section
          className={`tray-panel ${assist === "discovery" ? "discovery-tray" : ""}`}
          aria-label="Your sixteen physical cubes"
        >
          <div className="tray-intro">
            <p className="eyebrow">One box. Every word.</p>
            <h3>Your 16-cube tray</h3>
            <p>
              {assist === "quick"
                ? "Choose a cube and we’ll turn the right face up. Each cube can only go in one square."
                : "Hunt for a letter. Use the turn button to reveal another face, then tap or drag the cube into place."}
            </p>
            <div className="tray-count">
              <strong>{16 - usedCubes.size}</strong>
              <span>
                cubes ready
                <br />
                to build
              </span>
            </div>
            <span className="tray-edition">
              {edition === "modern" ? "Modern" : "Classic"} set ·{" "}
              {assist === "quick" ? "Quick-build" : "Discovery"}
            </span>
            <p className="tray-keyboard-tip">A–Z to build · ⌫ to undo</p>
          </div>
          <div
            className="boggle-tray"
            role="group"
            aria-label="Four by four Boggle tray"
          >
            {cubes.map((cube) => {
              const used = usedCubes.has(cube.id);
              const face = cube.faces[faces[cube.id]];
              return (
                <div
                  key={cube.id}
                  className={`tray-cube ${used ? "cube-used" : ""} ${drag?.moved && drag.cubeId === cube.id ? "cube-dragging" : ""}`}
                >
                  <button
                    className="cube-face"
                    type="button"
                    disabled={used || solved}
                    aria-label={`Cube ${cube.id + 1}, face ${face}${used ? ", in your word" : ", place cube"}`}
                    onPointerDown={(event) => pointerDown(event, cube.id)}
                    onPointerMove={pointerMove}
                    onPointerUp={pointerUp}
                    onPointerCancel={() => {
                      dragRef.current = null;
                      setDrag(null);
                    }}
                    onClick={(event) => {
                      if (event.detail === 0) placeCube(cube.id);
                    }}
                  >
                    <span>{face}</span>
                    <small>
                      {used ? "placed" : String(cube.id + 1).padStart(2, "0")}
                    </small>
                  </button>
                  {assist === "discovery" && (
                    <button
                      className="turn-cube"
                      type="button"
                      disabled={used || solved}
                      aria-label={`Turn cube ${cube.id + 1}; showing face ${faces[cube.id] + 1} of 6`}
                      onClick={() => {
                        setFaces((current) => ({
                          ...current,
                          [cube.id]: (current[cube.id] + 1) % 6,
                        }));
                        setFeedback(`Cube ${cube.id + 1} turned.`);
                      }}
                    >
                      <span aria-hidden="true">↻</span>
                      <small>{faces[cube.id] + 1}/6</small>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
      {drag?.moved && (
        <div
          className="drag-cube-ghost"
          style={{ left: drag.x - 32, top: drag.y - 32 }}
          aria-hidden="true"
        >
          {cubes[drag.cubeId].faces[faces[drag.cubeId]]}
        </div>
      )}
    </div>
  );
}
