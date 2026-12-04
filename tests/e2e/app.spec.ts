import { test, expect } from "@playwright/test";
import { FRY_WORDS } from "../../src/data/fry1000";
import { solveWord } from "../../src/lib/boggleSolver";

const rankOf = (word: string) =>
  FRY_WORDS.find((entry) => entry.word.toLowerCase() === word.toLowerCase())!
    .rank;

test("home mastery survives reload and backups merge with validation", async ({
  page,
}) => {
  await page.goto("/");
  const first = page.getByRole("button", {
    name: "Mark the as mastered",
    exact: true,
  });
  await first.click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Unmark the as mastered", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const backup = {
    app: "bogglebuild",
    version: 1,
    mastered: [2, 1000],
    updatedAt: "2026-12-04T12:00:00Z",
  };
  await page
    .getByLabel("Choose a progress backup")
    .setInputFiles({
      name: "progress.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
  await expect(page.getByRole("status")).toContainText(
    "2 mastered words added",
  );
  await expect(
    page.getByRole("button", { name: "Unmark the as mastered", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Choose a progress backup")
    .setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ ...backup, mastered: [1001] })),
    });
  await expect(page.getByRole("status")).toContainText("from 1 to 1,000");
  await expect(
    page.getByRole("progressbar", { name: "Fry words mastered" }),
  ).toHaveAttribute("aria-valuenow", "3");
});

for (const word of [
  "different",
  "job",
  "object",
  "quickly",
  "don't",
  "suffix",
  "temperature",
  "instruments",
]) {
  test(`keyboard builds ${word} with distinct physical cubes`, async ({
    page,
  }) => {
    await page.goto(`/play?rank=${rankOf(word)}`);
    await expect(
      page.getByRole("heading", { name: word, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".cube-face")).toHaveCount(16);
    await page.getByRole("heading", { name: word, exact: true }).click();
    await page.keyboard.type(word, { delay: 35 });
    const solution = solveWord(word);
    await expect(page.locator(".cube-used")).toHaveCount(
      solution.slots.length - solution.anchorCount,
    );
    await expect(page.locator(".anchor-slot")).toHaveCount(
      solution.anchorCount,
    );
    await page.getByRole("button", { name: "Check word", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: `You built ${word}!` }),
    ).toBeVisible();
    await page.reload();
    await expect(page.locator(".mastered-tag")).toBeVisible();
  });
}

test("audio dictation hides the answer and handles unavailable browser speech", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: undefined,
      configurable: true,
    });
  });
  await page.goto(`/play?mode=dictation&rank=${rankOf("different")}`);
  await expect(
    page.getByRole("heading", { name: "What did you hear?" }),
  ).toBeVisible();
  await expect(page.locator(".word-clue")).not.toContainText("different");
  await expect(
    page.getByRole("button", { name: "Switch to Guided Build" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Switch to Guided Build" }).click();
  await expect(
    page.getByRole("heading", { name: "different", exact: true }),
  ).toBeVisible();
});

test("tablet cubes support actual touch dragging and tap placement", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3000/play?mode=tablet");
  await expect(
    page.getByRole("button", { name: "Tablet tabletop" }),
  ).toHaveAttribute("aria-pressed", "true");
  const bounds = await page.locator(".cube-face").evaluateAll((elements) =>
    elements.map((element) => {
      const r = element.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    }),
  );
  expect(bounds.every((rect) => rect.top >= 0 && rect.bottom <= 768)).toBe(
    true,
  );
  const solution = solveWord("the");
  const first = solution.assignments.find(
    (assignment) => assignment.slotIndex === 0,
  )!;
  const cube = page.locator(".cube-face").nth(first.cubeId);
  const slot = page.locator('[data-slot-index="0"]');
  await cube.scrollIntoViewIfNeeded();
  const source = await cube.boundingBox();
  const destination = await slot.boundingBox();
  expect(source).toBeTruthy();
  expect(destination).toBeTruthy();
  const session = await context.newCDPSession(page);
  const from = {
    x: source!.x + source!.width / 2,
    y: source!.y + source!.height / 2,
  };
  const to = {
    x: destination!.x + destination!.width / 2,
    y: destination!.y + destination!.height / 2,
  };
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ ...from, id: 0 }],
  });
  for (let i = 1; i <= 8; i++)
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: from.x + ((to.x - from.x) * i) / 8,
          y: from.y + ((to.y - from.y) * i) / 8,
          id: 0,
        },
      ],
    });
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(slot).toContainText("T");
  await expect(page.locator(".cube-used")).toHaveCount(1);
  for (const assignment of solution.assignments.filter(
    (item) => item.slotIndex > 0,
  )) {
    await page.locator(".cube-face").nth(assignment.cubeId).tap();
  }
  await page.getByRole("button", { name: "Check word", exact: true }).tap();
  await expect(page.locator(".round-solved")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth + 1,
  );
  expect(overflow).toBe(false);
  await context.close();
});

test("physical desk mode reveals a self-check and persists screen calibration", async ({
  page,
}) => {
  await page.goto(`/play?mode=physical&rank=${rankOf("off")}`);
  await expect(page.locator(".anchor-slot")).toHaveCount(1);
  await expect(page.locator(".boggle-tray")).toHaveCount(0);
  await page.getByLabel("Place real cubes on the screen").check();
  await page.getByLabel("Cube size").focus();
  await page.getByLabel("Cube size").press("End");
  await expect(page.locator(".screen-test-square")).toHaveCSS("width", "140px");
  await page.reload();
  await page.getByLabel("Place real cubes on the screen").check();
  await expect(page.getByLabel("Cube size")).toHaveValue("140");
  await page.getByRole("button", { name: "Check my build" }).click();
  await expect(
    page.getByRole("heading", { name: "Does your build match?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /It matches! Next word/ }).click();
  await page.goto(`/play?rank=${rankOf("off")}`);
  await expect(page.locator(".mastered-tag")).toBeVisible();
});

test("workbook prints all words with exact scale, safe bounds, and correct chapter filtering", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/book");
  await expect(page.locator(".book-worksheet")).toHaveCount(130);
  await expect(page.locator(".book-worksheet .print-word-row")).toHaveCount(
    1000,
  );
  await page.emulateMedia({ media: "print" });
  const geometry = await page.evaluate(() => {
    const cube = document.querySelector(".print-cube")!.getBoundingClientRect();
    const paper = document
      .querySelector(".print-page")!
      .getBoundingClientRect();
    const ruler = document
      .querySelector(".calibration-ruler")!
      .getBoundingClientRect();
    const overflow = [...document.querySelectorAll(".print-page")]
      .filter((element) => {
        const page = element.getBoundingClientRect();
        return [
          ...element.querySelectorAll(
            ".print-cube,.print-word-bank,.print-clue,.answer-key-row,.cube-reference-row",
          ),
        ].some((child) => {
          const rect = child.getBoundingClientRect();
          return (
            rect.left < page.left - 1 ||
            rect.right > page.right + 1 ||
            rect.bottom > page.bottom + 1
          );
        });
      })
      .map((element) => element.getAttribute("data-page-number"));
    return {
      cube: { width: cube.width, height: cube.height },
      paper: { width: paper.width, height: paper.height },
      ruler: ruler.width,
      overflow,
    };
  });
  expect((geometry.cube.width * 25.4) / 96).toBeCloseTo(16, 1);
  expect((geometry.cube.height * 25.4) / 96).toBeCloseTo(16, 1);
  expect((geometry.paper.width * 25.4) / 96).toBeCloseTo(215.9, 1);
  expect((geometry.paper.height * 25.4) / 96).toBeCloseTo(279.4, 1);
  expect((geometry.ruler * 25.4) / 96).toBeCloseTo(100, 1);
  expect(geometry.overflow).toEqual([]);
  await page.emulateMedia({ media: "screen" });
  await page.getByLabel("Words to print").selectOption("10");
  await expect(page.locator(".book-worksheet")).toHaveCount(13);
  await expect(page.locator(".book-worksheet .print-word-row")).toHaveCount(
    100,
  );
  await expect(
    page.locator(".book-worksheet .print-word-row").first(),
  ).toHaveAttribute("data-rank", "901");
  await page.getByLabel("Your cube set").selectOption("classic");
  await expect(page.locator(".cube-reference-row")).toHaveCount(16);
});

test("custom sheet search, selections and individual letter hints work", async ({
  page,
}) => {
  await page.goto("/worksheet");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.getByLabel("Search all 1,000 words").fill("different");
  await page
    .locator(".word-selection-button")
    .filter({ hasText: "different" })
    .click();
  await expect(page.locator(".print-word-row")).toHaveCount(1);
  await expect(page.locator(".print-anchor")).toHaveCount(1);
  const hint = page.getByRole("button", {
    name: "different, position 1, D: show hint",
    exact: true,
  });
  await hint.click();
  await expect(
    page.getByRole("button", {
      name: "different, position 1, D: hide hint",
      exact: true,
    }),
  ).toContainText("D");
  await page.getByRole("button", { name: "Reset hints" }).click();
  await expect(
    page.getByRole("button", {
      name: "different, position 1, D: show hint",
      exact: true,
    }),
  ).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-page")).toHaveCount(1);
});

test("Discovery requires a displayed face and returning a cube unlocks its identity", async ({
  page,
}) => {
  await page.goto("/play");
  await page.getByLabel("Tray assist").selectOption("discovery");
  await expect(page.locator(".turn-cube")).toHaveCount(16);
  const cubeId = solveWord("the").assignments.find(
    (assignment) => assignment.slotIndex === 0,
  )!.cubeId;
  const face = page.locator(".cube-face").nth(cubeId);
  const turn = page.locator(".turn-cube").nth(cubeId);
  if ((await face.locator("span").innerText()) === "T") await turn.click();
  await face.click();
  await expect(page.locator(".round-feedback")).toContainText("Turn this cube");
  await expect(page.locator(".cube-used")).toHaveCount(0);
  for (
    let n = 0;
    n < 6 && (await face.locator("span").innerText()) !== "T";
    n++
  )
    await turn.click();
  await face.click();
  await expect(page.locator(".cube-used")).toHaveCount(1);
  await expect(face).toBeDisabled();
  await page
    .getByRole("button", { name: "Return T cube from square 1" })
    .click();
  await expect(face).toBeEnabled();
});

test("optional U shortcut and out-of-order touch undo work", async ({
  page,
}) => {
  await page.goto(`/play?rank=${rankOf("quickly")}`);
  await page.getByRole("heading", { name: "quickly", exact: true }).click();
  await page.keyboard.type("qickly", { delay: 35 });
  await page.getByRole("button", { name: "Check word", exact: true }).click();
  await expect(page.locator(".round-solved")).toBeVisible();
  await page.goto("/play");
  const assignments = solveWord("the").assignments;
  for (const index of [2, 0]) {
    await page
      .getByRole("button", { name: `Choose square ${index + 1}`, exact: true })
      .click();
    await page
      .locator(".cube-face")
      .nth(
        assignments.find((assignment) => assignment.slotIndex === index)!
          .cubeId,
      )
      .click();
  }
  await page
    .getByRole("button", { name: "Return last cube", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Choose square 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Return E cube from square 3",
      exact: true,
    }),
  ).toBeVisible();
});

test("physical checking, retrying, and skipping never award unconfirmed mastery", async ({
  page,
}) => {
  await page.goto("/play?mode=physical");
  await page.getByRole("button", { name: "Check my build" }).click();
  await page.getByRole("button", { name: "Let me try again" }).click();
  await page.getByRole("button", { name: /Skip for now/ }).click();
  await page.goto("/");
  await expect(
    page.getByRole("progressbar", { name: "Fry words mastered" }),
  ).toHaveAttribute("aria-valuenow", "0");
});
