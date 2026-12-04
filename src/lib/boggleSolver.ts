/**
 * Physical single-set Boggle matching. This is a spelling mat, not a Boggle
 * adjacency search: each distinct cube may supply at most one face per word.
 */
export type Edition = "modern" | "classic";

export interface BoggleCube {
  id: number;
  faces: string[];
}

export interface WordToken {
  type: "letter" | "apostrophe";
  text: string;
  /** Apostrophes are punctuation and never consume a cube slot. */
  slotIndex: number | null;
}

export interface BoggleSlot {
  index: number;
  letter: string;
  cubeId: number | null;
  isAnchor: boolean;
}

export interface CubeAssignment {
  slotIndex: number;
  cubeId: number;
  letter: string;
}

export interface BoggleSolution {
  word: string;
  edition: Edition;
  tokens: WordToken[];
  slots: BoggleSlot[];
  anchorCount: number;
  assignments: CubeAssignment[];
  playable: boolean;
}

export const CUBE_DISTRIBUTIONS: Record<Edition, readonly string[]> = {
  modern: [
    "AAEEGN",
    "ABBJOO",
    "ACHOPS",
    "AFFKPS",
    "AOOTTW",
    "CIMOTU",
    "DEILRX",
    "DELRVY",
    "DISTTY",
    "EEGHNW",
    "EEINSU",
    "EHRTVW",
    "EIOSST",
    "ELRTTY",
    "HIMNUQu",
    "HLNNRZ",
  ],
  classic: [
    "AACIOT",
    "ABILTY",
    "ABJMOQu",
    "ACDEMP",
    "ACELRS",
    "ADENVZ",
    "AHMORS",
    "BIFORX",
    "DENOSW",
    "DKNOTU",
    "EEFHIY",
    "EGKLUY",
    "EGINTV",
    "EHINPS",
    "ELPSTU",
    "GILRUW",
  ],
};

export const EDITION_LABELS: Record<Edition, string> = {
  modern: "Modern (1987 onward)",
  classic: "Classic (1972–1986)",
};

/** Preserve the six physical faces, including repeated letters and one Qu face. */
export function getCubes(edition: Edition = "modern"): BoggleCube[] {
  return CUBE_DISTRIBUTIONS[edition].map((distribution, id) => ({
    id,
    faces: distribution.match(/Qu|[A-Z]/g) ?? [],
  }));
}

export function normalizeWord(word: string): string {
  const normalized = word.trim().replace(/[\u2018\u2019\u02bc]/g, "'");
  if (!/^[a-z]+(?:'[a-z]+)*$/i.test(normalized)) {
    throw new Error(
      "Use a word containing letters and optional internal apostrophes.",
    );
  }
  return normalized;
}

export function tokenizeWord(word: string): WordToken[] {
  const normalized = normalizeWord(word);
  const parts = normalized.match(/qu|'|[a-z]/gi) ?? [];
  let nextSlot = 0;
  return parts.map((part) =>
    part === "'"
      ? { type: "apostrophe", text: "'", slotIndex: null }
      : {
          type: "letter",
          text: part.toLowerCase() === "qu" ? "Qu" : part.toUpperCase(),
          slotIndex: nextSlot++,
        },
  );
}

export interface MatchingResult {
  assignments: CubeAssignment[];
  unmatchedSlotIndices: number[];
  size: number;
}

/**
 * Maximum bipartite matching using augmenting paths (Kuhn's algorithm).
 * Left vertices are letter positions; right vertices are distinct physical
 * cubes. Reassigning an earlier position prevents greedy allocation failures.
 * The deterministic priority controls only which equally optimal slot anchors:
 * scarce faces first, the first repeated letter before the second, and J last.
 */
export function matchAvailableSlots(
  slots: Pick<BoggleSlot, "index" | "letter">[],
  edition: Edition = "modern",
  unavailableCubeIds: Iterable<number> = [],
): MatchingResult {
  const cubes = getCubes(edition);
  const unavailable = new Set(unavailableCubeIds);
  const options = new Map(
    slots.map((slot) => [
      slot.index,
      cubes
        .filter(
          (cube) =>
            !unavailable.has(cube.id) && cube.faces.includes(slot.letter),
        )
        .map((cube) => cube.id),
    ]),
  );
  const orderedSlots = [...slots].sort((a, b) => {
    const anchorJ = Number(a.letter === "J") - Number(b.letter === "J");
    return (
      anchorJ ||
      (options.get(a.index)?.length ?? 0) -
        (options.get(b.index)?.length ?? 0) ||
      a.index - b.index
    );
  });
  const cubeToSlot = new Map<number, number>();

  function augment(slotIndex: number, visitedCubes: Set<number>): boolean {
    for (const cubeId of options.get(slotIndex) ?? []) {
      if (visitedCubes.has(cubeId)) continue;
      visitedCubes.add(cubeId);
      const previousSlot = cubeToSlot.get(cubeId);
      if (previousSlot === undefined || augment(previousSlot, visitedCubes)) {
        cubeToSlot.set(cubeId, slotIndex);
        return true;
      }
    }
    return false;
  }

  for (const slot of orderedSlots) augment(slot.index, new Set());
  const slotToCube = new Map(
    [...cubeToSlot].map(([cubeId, slotIndex]) => [slotIndex, cubeId]),
  );
  const assignments: CubeAssignment[] = [];
  const unmatchedSlotIndices: number[] = [];
  for (const slot of slots) {
    const cubeId = slotToCube.get(slot.index);
    if (cubeId === undefined) unmatchedSlotIndices.push(slot.index);
    else
      assignments.push({ slotIndex: slot.index, cubeId, letter: slot.letter });
  }
  return { assignments, unmatchedSlotIndices, size: assignments.length };
}

export function solveWord(
  word: string,
  edition: Edition = "modern",
): BoggleSolution {
  const normalized = normalizeWord(word);
  const tokens = tokenizeWord(normalized);
  const letterSlots = tokens
    .filter((token) => token.type === "letter")
    .map((token) => ({
      index: token.slotIndex!,
      letter: token.text,
    }));
  const matching = matchAvailableSlots(letterSlots, edition);
  const assigned = new Map(
    matching.assignments.map((a) => [a.slotIndex, a.cubeId]),
  );
  const slots = letterSlots.map(
    (slot): BoggleSlot => ({
      ...slot,
      cubeId: assigned.get(slot.index) ?? null,
      isAnchor: !assigned.has(slot.index),
    }),
  );
  return {
    word: normalized,
    edition,
    tokens,
    slots,
    anchorCount: matching.unmatchedSlotIndices.length,
    assignments: matching.assignments,
    playable: slots.every((slot) => slot.isAnchor || slot.cubeId !== null),
  };
}

/**
 * Checks a partial player placement and proves that all remaining non-anchor
 * positions can still be filled. It rejects invalid faces, duplicate cubes,
 * placements on anchors, and a locally correct move that causes a dead end.
 */
export function canCompleteWithAssignments(
  solution: BoggleSolution,
  placed: Record<number, number>,
): boolean {
  const cubes = getCubes(solution.edition);
  const used = new Set<number>();
  const filled = new Set<number>();
  for (const [key, cubeId] of Object.entries(placed)) {
    const slotIndex = Number(key);
    const slot = solution.slots.find(
      (candidate) => candidate.index === slotIndex,
    );
    if (
      !Number.isInteger(slotIndex) ||
      !Number.isInteger(cubeId) ||
      !slot ||
      slot.isAnchor ||
      used.has(cubeId) ||
      filled.has(slotIndex)
    )
      return false;
    if (!cubes[cubeId]?.faces.includes(slot.letter)) return false;
    used.add(cubeId);
    filled.add(slotIndex);
  }
  const remaining = solution.slots.filter(
    (slot) => !slot.isAnchor && !filled.has(slot.index),
  );
  return (
    matchAvailableSlots(remaining, solution.edition, used).size ===
    remaining.length
  );
}

/** A stable, human-readable explanation shared by print and screen experiences. */
export function anchorExplanation(
  word: string,
  edition: Edition = "modern",
): string | null {
  const solution = solveWord(word, edition);
  if (!solution.anchorCount) return null;
  const letters = solution.slots
    .filter((slot) => slot.isAnchor)
    .map((slot) => slot.letter)
    .join(", ");
  if (edition === "modern" && /b/i.test(word) && /j/i.test(word)) {
    return "B and J share one cube. The printed J lets you use that cube for B.";
  }
  if (word.toLowerCase() === "suffix" && edition === "classic") {
    return "The Classic X shares one of its two F cubes. Use the printed F and save that cube for X.";
  }
  if (edition === "modern" && /f.*f/i.test(word)) {
    return "There is only one F cube. Use the printed F and build the remaining letters.";
  }
  if (edition === "modern" && /b.*b/i.test(word)) {
    return "There is only one B cube. Use the printed B and build the remaining letters.";
  }
  return `The printed ${letters} ${solution.anchorCount === 1 ? "tile frees" : "tiles free"} a shared cube for the other letters.`;
}
