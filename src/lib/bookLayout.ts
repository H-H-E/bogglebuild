import { FRY_WORDS, type FryWord } from "@/data/fry1000";
import { solveWord, type Edition } from "@/lib/boggleSolver";

export const WORDS_PER_PAGE = 7;
export const BOOK_WORDS_PER_PAGE = 8;
export const PAPER_WIDTH_MM = 215.9;
export const PAPER_HEIGHT_MM = 279.4;
export const CUBE_SIZE_MM = 16;
export const CUBE_GAP_MM = 2.2;

export type Scaffold = "blank" | "first" | "trace";
export type BookScope = "all" | number;
type PageBase = { number: number; title: string };
export type WorksheetPage = PageBase & {
  kind: "worksheet";
  hundred: number;
  part: number;
  totalParts: number;
  words: FryWord[];
};
export type BookPage =
  | (PageBase & { kind: "cover" | "howto" | "contents" | "cubes" })
  | (PageBase & { kind: "tracker"; hundreds: number[] })
  | WorksheetPage
  | (PageBase & {
      kind: "anchors";
      words: FryWord[];
      part: number;
      totalParts: number;
    })
  | (PageBase & {
      kind: "answers";
      entries: WorksheetPage[];
      part: number;
      totalParts: number;
    });
export type ChapterIndex = {
  hundred: number;
  firstPage: number;
  lastPage: number;
};
export type BookLayout = {
  pages: BookPage[];
  chapters: ChapterIndex[];
  words: FryWord[];
  anchorWords: FryWord[];
};

export function chunk<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );
}

export function hundredRange(hundred: number): string {
  return `${(hundred - 1) * 100 + 1}–${hundred * 100}`;
}

/** A hundred divides into nine eight-word and four seven-word pages. */
export function paginateChapter(words: FryWord[]): FryWord[][] {
  if (words.length === 0) return [];
  const count = Math.ceil(words.length / BOOK_WORDS_PER_PAGE);
  const baseSize = Math.floor(words.length / count);
  const largerPages = words.length % count;
  let offset = 0;
  return Array.from({ length: count }, (_, index) => {
    const size = baseSize + (index < largerPages ? 1 : 0);
    const page = words.slice(offset, offset + size);
    offset += size;
    return page;
  });
}

/** Page numbers are assigned once, then reused by the contents and answer key. */
export function makeBookLayout(scope: BookScope, edition: Edition): BookLayout {
  const hundreds =
    scope === "all" ? Array.from({ length: 10 }, (_, i) => i + 1) : [scope];
  const words = FRY_WORDS.filter((entry) => hundreds.includes(entry.hundred));
  const pages: BookPage[] = [];
  const chapters: ChapterIndex[] = [];
  const add = (page: Omit<BookPage, "number"> | Record<string, unknown>) => {
    pages.push({ ...page, number: pages.length + 1 } as BookPage);
  };
  add({ kind: "cover", title: "Cover" });
  add({ kind: "howto", title: "How to use & scale check" });
  add({ kind: "contents", title: "Contents" });
  for (const group of chunk(hundreds, 2)) {
    add({
      kind: "tracker",
      title: `Mastery tracker · hundreds ${group.join(" & ")}`,
      hundreds: group,
    });
  }
  for (const hundred of hundreds) {
    const firstPage = pages.length + 1;
    const groups = paginateChapter(
      words.filter((entry) => entry.hundred === hundred),
    );
    groups.forEach((group, index) =>
      add({
        kind: "worksheet",
        title: `Hundred ${hundred} · words ${group[0].rank}–${group[group.length - 1].rank}`,
        hundred,
        part: index + 1,
        totalParts: groups.length,
        words: group,
      }),
    );
    chapters.push({ hundred, firstPage, lastPage: pages.length });
  }
  const anchorWords = words.filter(
    (entry) => solveWord(entry.word, edition).anchorCount > 0,
  );
  const anchorGroups = chunk(anchorWords, 6);
  // A reference page remains useful even when a selected chapter needs no anchors.
  if (anchorGroups.length === 0) anchorGroups.push([]);
  anchorGroups.forEach((group, index) =>
    add({
      kind: "anchors",
      title: `Appendix A · anchor words${anchorGroups.length > 1 ? ` ${index + 1}` : ""}`,
      words: group,
      part: index + 1,
      totalParts: anchorGroups.length,
    }),
  );
  add({ kind: "cubes", title: "Appendix B · your 16 cubes" });
  const worksheets = pages.filter(
    (page): page is WorksheetPage => page.kind === "worksheet",
  );
  const answerGroups = chunk(worksheets, 36);
  answerGroups.forEach((entries, index) =>
    add({
      kind: "answers",
      title: `Answer key · ${index + 1} of ${answerGroups.length}`,
      entries,
      part: index + 1,
      totalParts: answerGroups.length,
    }),
  );
  return { pages, chapters, words, anchorWords };
}

/** A context clue should not accidentally print the answer in a blank-cube task. */
export function sentenceWithBlank(word: FryWord): string {
  const escaped = word.word
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/'/g, "['’]");
  return word.clue.replace(
    new RegExp(`(?<![A-Za-z])${escaped}(?![A-Za-z])`, "gi"),
    "______",
  );
}
