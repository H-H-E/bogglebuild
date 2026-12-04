import assert from "node:assert/strict";
import test from "node:test";
import { FRY_WORDS } from "../src/data/fry1000";
import {
  canCompleteWithAssignments,
  getCubes,
  matchAvailableSlots,
  solveWord,
  tokenizeWord,
  type Edition,
} from "../src/lib/boggleSolver";

/** Independent subset search used only on small adversarial cases. */
function independentMaximum(word: string, edition: Edition): number {
  const letters = tokenizeWord(word)
    .filter((token) => token.type === "letter")
    .map((token) => token.text);
  const cubes = getCubes(edition);
  let masks = new Set([0]);
  for (const letter of letters) {
    const next = new Set(masks); // An unmatched slot is permitted for this oracle.
    for (const mask of masks) {
      for (const cube of cubes) {
        if (!(mask & (1 << cube.id)) && cube.faces.includes(letter))
          next.add(mask | (1 << cube.id));
      }
    }
    masks = next;
  }
  return Math.max(
    ...[...masks].map((mask) => mask.toString(2).replace(/0/g, "").length),
  );
}

test("every physical die has six faces; repeated faces never create extra cubes", () => {
  for (const edition of ["modern", "classic"] as const) {
    const cubes = getCubes(edition);
    assert.equal(cubes.length, 16);
    assert.deepEqual(
      cubes.map((cube) => cube.id),
      Array.from({ length: 16 }, (_, id) => id),
    );
    assert.ok(cubes.every((cube) => cube.faces.length === 6));
    assert.equal(cubes.filter((cube) => cube.faces.includes("Qu")).length, 1);
  }
  assert.equal(
    getCubes("modern")[3].faces.filter((face) => face === "F").length,
    2,
  );
  assert.equal(solveWord("off").anchorCount, 1);
});

test("Qu is one cube and apostrophes never consume a cube", () => {
  assert.deepEqual(
    tokenizeWord("QuIeT").map((token) => token.text),
    ["Qu", "I", "E", "T"],
  );
  assert.equal(solveWord("square").slots.length, 5);
  const contraction = solveWord("DON’T");
  assert.equal(contraction.slots.length, 4);
  assert.deepEqual(
    contraction.tokens.map((token) => token.slotIndex),
    [0, 1, 2, null, 3],
  );
  assert.equal(solveWord("I'll").slots.length, 3);
  assert.equal(solveWord("ququ").anchorCount, 1);
  assert.equal(
    solveWord("q").anchorCount,
    1,
    "A Qu face cannot stand for Q alone.",
  );
  for (const invalid of ["", "two words", "x3", "'cat", "cat'", "can''t", "🙂"])
    assert.throws(() => tokenizeWord(invalid));
});

test("maximum matching agrees with an independent subset oracle on contentious words", () => {
  for (const edition of ["modern", "classic"] as const) {
    for (const word of [
      "ab",
      "box",
      "job",
      "baby",
      "off",
      "affix",
      "suffix",
      "faff",
      "jazz",
      "queen",
      "ququ",
      "zizz",
      "bbb",
      "tttttt",
    ]) {
      const solved = solveWord(word, edition);
      assert.equal(
        solved.assignments.length,
        independentMaximum(word, edition),
        `${edition}: ${word}`,
      );
    }
  }
});

test("anchors use the second scarce consonant or J while preserving minimum counts", () => {
  const cases: [string, number, string][] = [
    ["different", 3, "F"],
    ["difference", 3, "F"],
    ["difficult", 3, "F"],
    ["off", 2, "F"],
    ["office", 2, "F"],
    ["effect", 2, "F"],
    ["probably", 5, "B"],
    ["baby", 2, "B"],
    ["job", 0, "J"],
    ["object", 2, "J"],
    ["subject", 3, "J"],
    ["suffix", 3, "F"],
  ];
  for (const [word, index, letter] of cases) {
    const anchors = solveWord(word).slots.filter((slot) => slot.isAnchor);
    assert.deepEqual(
      anchors.map((slot) => [slot.index, slot.letter]),
      [[index, letter]],
      word,
    );
  }
  assert.equal(solveWord("different", "classic").anchorCount, 0);
  assert.deepEqual(
    solveWord("suffix", "classic")
      .slots.filter((slot) => slot.isAnchor)
      .map((slot) => slot.index),
    [3],
  );
});

test("partial placement validation prevents greedy dead ends and illegal cube reuse", () => {
  const about = solveWord("about");
  assert.equal(
    canCompleteWithAssignments(about, { 0: 1 }),
    false,
    "Using the B-only cube for A strands B.",
  );
  assert.equal(canCompleteWithAssignments(about, { 0: 0 }), true);
  assert.equal(canCompleteWithAssignments(about, { 0: 0, 1: 0 }), false);
  assert.equal(canCompleteWithAssignments(about, { 9: 0 }), false);
  assert.equal(canCompleteWithAssignments(about, { 0: 99 }), false);
  assert.equal(
    canCompleteWithAssignments(about, { 0: 6 }),
    false,
    "Wrong face.",
  );
  assert.equal(
    canCompleteWithAssignments(about, { 0: 0, "00": 2 } as Record<
      number,
      number
    >),
    false,
  );
  assert.equal(
    canCompleteWithAssignments(solveWord("job"), { 0: 1 }),
    false,
    "An anchor consumes no physical cube.",
  );
  assert.equal(
    canCompleteWithAssignments(solveWord("box", "classic"), { 0: 7 }),
    false,
    "Save the only X cube.",
  );
  const available = matchAvailableSlots([{ index: 0, letter: "B" }], "modern", [
    1,
  ]);
  assert.equal(available.size, 0);
});

test("both editions spell all 1000 entries with valid unique cube assignments", () => {
  for (const edition of ["modern", "classic"] as const) {
    const cubes = getCubes(edition);
    let anchors = 0;
    for (const entry of FRY_WORDS) {
      const solution = solveWord(entry.word, edition);
      assert.ok(solution.playable);
      assert.equal(
        solution.assignments.length + solution.anchorCount,
        solution.slots.length,
      );
      assert.equal(
        new Set(solution.assignments.map((a) => a.cubeId)).size,
        solution.assignments.length,
      );
      assert.ok(
        solution.assignments.every((a) =>
          cubes[a.cubeId].faces.includes(a.letter),
        ),
      );
      assert.ok(solution.anchorCount <= 1);
      anchors += solution.anchorCount;
    }
    assert.equal(anchors, edition === "modern" ? 12 : 1);
  }
});
