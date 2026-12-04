import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { FRY_WORDS } from "../src/data/fry1000";
import {
  canCompleteWithAssignments,
  getCubes,
  solveWord,
  tokenizeWord,
  type Edition,
} from "../src/lib/boggleSolver";

const EXPECTED_MODERN_COLLISIONS = [
  "off",
  "different",
  "difference",
  "difficult",
  "effect",
  "office",
  "baby",
  "probably",
  "job",
  "object",
  "subject",
  "suffix",
].sort();

const EXPECTED_CONTRACTIONS = [
  "don't",
  "it's",
  "didn't",
  "I'll",
  "can't",
  "let's",
  "couldn't",
  "you're",
  "won't",
  "wasn't",
  "we'll",
  "isn't",
  "wouldn't",
  "doesn't",
].sort();

// Guards the documented rank order, not just a count that any 1,000 words pass.
const EXPECTED_SEQUENCE_SHA256 =
  "f64352d089f3044cc3f32248a51aaa5754b94256224fa8bd98b97033c5405c6a";

assert.equal(
  FRY_WORDS.length,
  1000,
  "The dataset must include all 1,000 ranks.",
);
assert.equal(
  new Set(FRY_WORDS.map((entry) => entry.word.toLowerCase())).size,
  1000,
  "All words must be unique.",
);
assert.equal(
  createHash("sha256")
    .update(FRY_WORDS.map((entry) => entry.word).join("\n"))
    .digest("hex"),
  EXPECTED_SEQUENCE_SHA256,
  "The referenced Fry sequence changed; review source provenance before updating this guard.",
);
assert.deepEqual(
  FRY_WORDS.filter((entry) => entry.word.includes("'"))
    .map((entry) => entry.word)
    .sort(),
  EXPECTED_CONTRACTIONS,
);

for (let hundred = 1; hundred <= 10; hundred++) {
  assert.equal(
    FRY_WORDS.filter((word) => word.hundred === hundred).length,
    100,
    `Hundred ${hundred} must contain 100 words.`,
  );
}

for (const [index, entry] of FRY_WORDS.entries()) {
  assert.equal(
    entry.rank,
    index + 1,
    `Missing or misplaced rank ${index + 1}.`,
  );
  assert.equal(entry.hundred, Math.floor(index / 100) + 1);
  assert.ok(
    entry.clue.length >= 15 && entry.clue.length <= 90,
    `Clue length for ${entry.word}.`,
  );
  const escapedWord = entry.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.match(
    entry.clue,
    new RegExp(`(?<![a-z])${escapedWord}(?![a-z])`, "i"),
    `The original sentence must contain ${entry.word}.`,
  );
}

const report: {
  edition: Edition;
  zeroAnchors: number;
  oneAnchor: number;
  playable: number;
}[] = [];
for (const edition of ["modern", "classic"] as const) {
  const cubes = getCubes(edition);
  assert.equal(cubes.length, 16);
  assert.ok(
    cubes.every((cube) => cube.faces.length === 6),
    `${edition}: each cube has six faces.`,
  );
  assert.equal(cubes.filter((cube) => cube.faces.includes("Qu")).length, 1);
  const collisions: string[] = [];
  let playable = 0;

  for (const { word, rank } of FRY_WORDS) {
    const solution = solveWord(word, edition);
    assert.ok(
      solution.playable,
      `${edition} #${rank} ${word} must be playable.`,
    );
    assert.ok(
      solution.anchorCount <= 1,
      `${edition} ${word} may need at most one anchor.`,
    );
    const tokens = tokenizeWord(word);
    const letterTokens = tokens.filter((token) => token.type === "letter");
    assert.equal(solution.slots.length, letterTokens.length);
    assert.equal(
      solution.slots.filter((slot) => slot.isAnchor).length,
      solution.anchorCount,
    );
    assert.equal(
      solution.assignments.length + solution.anchorCount,
      solution.slots.length,
    );
    assert.equal(
      new Set(solution.assignments.map((assignment) => assignment.cubeId)).size,
      solution.assignments.length,
      `${word}: a physical cube cannot be used twice.`,
    );
    assert.deepEqual(
      solution,
      solveWord(word, edition),
      `${word}: matching must be deterministic.`,
    );

    for (const slot of solution.slots) {
      assert.equal(slot.index, solution.slots.indexOf(slot));
      assert.equal(slot.letter, letterTokens[slot.index].text);
      if (slot.isAnchor) assert.equal(slot.cubeId, null);
      else {
        assert.notEqual(slot.cubeId, null);
        assert.ok(
          cubes[slot.cubeId!].faces.includes(slot.letter),
          `${word}: the assigned cube must have the required face.`,
        );
      }
    }
    assert.ok(
      tokens
        .filter((token) => token.type === "apostrophe")
        .every((token) => token.slotIndex === null),
    );
    // Every prefix of the produced solution must remain completable. This is
    // also the predicate used to prevent dead ends during interactive play.
    const placed: Record<number, number> = {};
    assert.ok(canCompleteWithAssignments(solution, placed));
    for (const assignment of solution.assignments) {
      placed[assignment.slotIndex] = assignment.cubeId;
      assert.ok(
        canCompleteWithAssignments(solution, placed),
        `${word}: partial placements must remain completable.`,
      );
    }
    if (solution.anchorCount) collisions.push(word.toLowerCase());
    playable++;
  }

  if (edition === "modern") {
    assert.equal(
      1000 - collisions.length,
      988,
      "Exactly 988 Modern words need no anchor.",
    );
    assert.equal(
      collisions.length,
      12,
      "Exactly 12 Modern words need one anchor.",
    );
    assert.deepEqual(collisions.sort(), EXPECTED_MODERN_COLLISIONS);
  } else {
    assert.deepEqual(
      collisions,
      ["suffix"],
      "Only suffix needs a Classic anchor.",
    );
  }
  assert.equal(playable, 1000);
  report.push({
    edition,
    zeroAnchors: 1000 - collisions.length,
    oneAnchor: collisions.length,
    playable,
  });
}

console.table(report);
console.log(
  "Verified: all 1,000 ranked Fry words, 1,000 context clues, ten complete hundreds, and all 14 contractions.",
);
console.log(
  "Verified: 2,000 deterministic edition/word solutions, distinct cube assignments, Qu faces, punctuation, and partial placements.",
);
console.log(
  "Modern: 988 words without anchors + 12 words with one anchor = 1,000 playable.",
);
console.log(
  "Classic: 999 words without anchors + suffix with one anchor = 1,000 playable.",
);
