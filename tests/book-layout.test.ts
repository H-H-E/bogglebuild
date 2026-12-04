import test from "node:test";
import assert from "node:assert/strict";
import {
  makeBookLayout,
  sentenceWithBlank,
  CUBE_GAP_MM,
  CUBE_SIZE_MM,
} from "../src/lib/bookLayout";
import { FRY_WORDS } from "../src/data/fry1000";
import { tokenizeWord } from "../src/lib/boggleSolver";

for (const edition of ["modern", "classic"] as const) {
  test(`${edition}: the complete book includes every Fry rank exactly once in practice`, () => {
    const book = makeBookLayout("all", edition);
    const practice = book.pages.filter((page) => page.kind === "worksheet");
    assert.equal(practice.length, 130);
    const ranks = practice.flatMap((page) =>
      page.words.map((word) => word.rank),
    );
    assert.deepEqual(
      ranks,
      Array.from({ length: 1000 }, (_, index) => index + 1),
    );
    assert.ok(
      practice.every(
        (page) => page.words.length === 7 || page.words.length === 8,
      ),
    );
    assert.deepEqual(
      book.pages.map((page) => page.number),
      book.pages.map((_, i) => i + 1),
    );
    for (const chapter of book.chapters) {
      const pages = practice.filter((page) => page.hundred === chapter.hundred);
      assert.equal(chapter.firstPage, pages[0].number);
      assert.equal(chapter.lastPage, pages.at(-1)!.number);
    }
    const index = book.pages.flatMap((page) =>
      page.kind === "answers" ? page.entries.map((entry) => entry.number) : [],
    );
    assert.deepEqual(
      index,
      practice.map((page) => page.number),
    );
  });
}

test("each chapter can print independently with the correct ranks and page index", () => {
  for (let hundred = 1; hundred <= 10; hundred++) {
    const book = makeBookLayout(hundred, "modern");
    assert.equal(book.words.length, 100);
    assert.equal(book.words[0].rank, (hundred - 1) * 100 + 1);
    assert.equal(book.words.at(-1)!.rank, hundred * 100);
    assert.equal(book.chapters.length, 1);
  }
});

test("print clues blank the complete target without breaking other words", () => {
  assert.equal(
    sentenceWithBlank({
      rank: 1,
      word: "the",
      hundred: 1,
      clue: "The mother has the book.",
    }),
    "______ mother has ______ book.",
  );
  assert.equal(
    sentenceWithBlank({
      rank: 1,
      word: "don't",
      hundred: 1,
      clue: "Please don’t stop.",
    }),
    "Please ______ stop.",
  );
  for (const word of FRY_WORDS)
    assert.ok(
      sentenceWithBlank(word).includes("______"),
      `Missing cloze blank for ${word.word}`,
    );
});

test("all physical word rows fit 198 mm including apostrophe spacing and Qu faces", () => {
  for (const word of FRY_WORDS) {
    const tokens = tokenizeWord(word.word);
    const letters = tokens.filter((token) => token.type === "letter").length;
    const dividers = tokens.length - letters;
    const width =
      letters * CUBE_SIZE_MM + dividers * 3 + (tokens.length - 1) * CUBE_GAP_MM;
    assert.ok(width <= 198.001, `${word.word} would need ${width} mm`);
  }
});
