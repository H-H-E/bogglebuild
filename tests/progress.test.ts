import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyProgress,
  mergeProgress,
  parseProgressBackup,
} from "../src/lib/progress";

test("valid backups retain unique sorted mastery ranks", () => {
  const parsed = parseProgressBackup(
    JSON.stringify({ ...emptyProgress(), mastered: [1000, 1, 1000, 78] }),
  );
  assert.deepEqual(parsed.mastered, [1, 78, 1000]);
});

test("invalid backups cannot introduce out-of-range or untrusted state", () => {
  for (const value of [
    "null",
    "{}",
    "{",
    JSON.stringify({ ...emptyProgress(), version: 2 }),
    JSON.stringify({ ...emptyProgress(), mastered: [0] }),
    JSON.stringify({ ...emptyProgress(), mastered: [1001] }),
    JSON.stringify({ ...emptyProgress(), mastered: ["1"] }),
    JSON.stringify({ ...emptyProgress(), mastered: [1.5] }),
    JSON.stringify({ ...emptyProgress(), updatedAt: "bad" }),
    " ".repeat(100001),
  ]) {
    assert.throws(() => parseProgressBackup(value));
  }
});

test("import merges rather than discards existing mastery", () => {
  const merged = mergeProgress(
    { ...emptyProgress(), mastered: [1, 99] },
    { ...emptyProgress(), mastered: [99, 501] },
  );
  assert.deepEqual(merged.mastered, [1, 99, 501]);
});
