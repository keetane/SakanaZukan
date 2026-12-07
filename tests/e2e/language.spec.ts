import { test, expect, type Page } from "@playwright/test";
const KEY = "typing-fishing.save";
async function language(page: Page, value: "ja" | "en") {
  await page.getByTestId("language-switch").first().selectOption(value);
  await expect(page.locator("html")).toHaveAttribute("lang", value);
  await expect(page.getByTestId("language-switch").first()).toBeEnabled();
}
async function englishProfile(page: Page) {
  await page.goto("./");
  await language(page, "en");
  await page
    .getByRole("button", { name: "Create a captain", exact: true })
    .click();
  await page.getByLabel("Nickname").fill("Coral");
  await page
    .getByRole("button", { name: "Start with this captain", exact: true })
    .click();
  await expect(page.getByText("Hello, Captain Coral.")).toBeVisible();
}
async function englishOnly(page: Page) {
  const leftovers = await page.locator("body").evaluate((body) => {
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const found: string[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode,
        parent = node.parentElement;
      if (
        !parent ||
        parent.closest('option,script,style,[lang="ja"],[data-credit-identity]') ||
        !parent.getClientRects().length
      )
        continue;
      const text = node.textContent?.trim() ?? "";
      if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text))
        found.push(text);
    }
    return found;
  });
  expect(leftovers).toEqual([]);
}
test("English across the whole trip, collection, progress and settings; records survive switching", async ({
  page,
}) => {
  const requests: string[] = [],
    errors: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install();
  await englishProfile(page);
  await englishOnly(page);
  await page.getByRole("button", { name: "Go fishing", exact: true }).click();
  await englishOnly(page);
  await page.getByRole("button", { name: "30s", exact: true }).click();
  await page.getByRole("button", { name: /Lv.3 Short Japanese words/ }).click();
  await page
    .getByRole("button", { name: "Start fishing", exact: true })
    .click();
  await expect(page.locator(".sea-scene:not(.decorative)")).toBeVisible();
  await expect(page.locator(".sea-scene:not(.decorative)")).toHaveAttribute("data-ready", "true");
  await page.clock.runFor(5200);
  await expect(page.getByTestId("question")).toHaveAttribute("lang", "ja");
  await expect(page.getByTestId("language-switch").first()).toBeDisabled();
  await page.getByTestId("typing-area").focus();
  for (let i = 0; i < 30; i++) {
    const key = await page.getByTestId("next-key").innerText();
    await page.keyboard.type(key);
  }
  await englishOnly(page);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Take a little break" }),
  ).toBeVisible();
  await englishOnly(page);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await page.clock.fastForward(31000);
  await page.clock.runFor(4000);
  await expect(
    page.getByRole("heading", { name: "Your session results" }),
  ).toBeVisible();
  await expect(
    page.getByText("Saved in this browser", { exact: true }),
  ).toBeVisible();
  await englishOnly(page);
  const record = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).profiles[0].sessions[0],
    KEY,
  );
  expect(record.correct).toBe(30);
  expect(record.levelId).toBe("JP3");
  await language(page, "ja");
  await expect(
    page.getByRole("heading", { name: "今回のきろく" }),
  ).toBeVisible();
  await language(page, "en");
  await page
    .getByRole("button", { name: "View collection", exact: true })
    .click();
  await englishOnly(page);
  await page.getByRole("button", { name: /^Details for / }).click();
  await expect(page.getByRole("dialog")).toContainText("Your largest");
  await englishOnly(page);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Progress", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your progress", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".weekday")).toHaveText([
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
  ]);
  await englishOnly(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Language", exact: true }),
  ).toBeVisible();
  await englishOnly(page);
  await page
    .getByRole("button", { name: "Delete this captain", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("cannot be undone");
  await englishOnly(page);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const records = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).profiles[0].sessions,
    KEY,
  );
  expect(records).toHaveLength(1);
  expect(records[0]).toEqual(record);
  expect(
    requests.every((url) => new URL(url).origin === "http://127.0.0.1:4173"),
  ).toBe(true);
  expect(errors).toEqual([]);
});
test("each captain keeps a language, and anonymous choice survives reload", async ({
  page,
}) => {
  await page.goto("./");
  await language(page, "en");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Create a captain", exact: true }),
  ).toBeVisible();
  await language(page, "ja");
  await page.getByRole("button", { name: "船長をつくる", exact: true }).click();
  await page.getByLabel("ニックネーム").fill("Sora");
  await page.getByRole("button", { name: "この船長ではじめる" }).click();
  await page.getByRole("button", { name: /Sora.*⌄/ }).click();
  await page.getByRole("button", { name: "船長をつくる", exact: true }).click();
  await page.getByLabel("ニックネーム").fill("Coral");
  await page.getByRole("button", { name: "この船長ではじめる" }).click();
  await language(page, "en");
  await page.getByRole("button", { name: /Coral.*⌄/ }).click();
  await page.getByRole("button", { name: /^Sora / }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await page.getByRole("button", { name: /Sora.*⌄/ }).click();
  await page.getByRole("button", { name: /^Coral / }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Hello, Captain Coral.")).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const profiles = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).profiles,
    KEY,
  );
  expect(
    profiles.map(
      (p: { settings: { language: string } }) => p.settings.language,
    ),
  ).toEqual(["ja", "en"]);
});
test("corrupt saves can show English errors without overwriting original data", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate((key) => localStorage.setItem(key, "{damaged"), KEY);
  await page.reload();
  await language(page, "en");
  await expect(page.getByRole("alert")).toContainText(
    "original data has not been erased",
  );
  await englishOnly(page);
  await page
    .getByRole("button", { name: "Review and reset data", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("cannot be undone");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe(
    "{damaged",
  );
});
for (const width of [1365, 768, 390])
  test(`English layouts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await englishProfile(page);
    await englishOnly(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/english-home-${width}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Go fishing", exact: true }).click();
    await englishOnly(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/english-setup-${width}.png`,
      fullPage: true,
    });
  });
