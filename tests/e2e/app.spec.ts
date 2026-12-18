import { test, expect, chromium, type Page } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
const fishData = JSON.parse(readFileSync('src/data/fish.json', 'utf8'));
const KEY = "typing-fishing.save";
async function createProfile(page: Page, name = "うみまる") {
  await page.goto("./");
  await page.getByRole("button", { name: "船長をつくる", exact: true }).click();
  await page.getByLabel("ニックネーム").fill(name);
  await page.getByRole("button", { name: "この船長ではじめる" }).click();
  await expect(page.getByText(`こんにちは、${name}船長。`)).toBeVisible();
}
async function start(page: Page, duration = 30, level = "Lv.1 アルファベット") {
  await page.getByRole("button", { name: "釣りにでかける" }).click();
  await page
    .getByRole("button", { name: `${duration}秒`, exact: true })
    .click();
  await page.getByRole("button", { name: level, exact: false }).click();
  await page
    .getByRole("button", { name: "釣りをはじめる", exact: true })
    .click();
  await expect(page.locator(".sea-scene:not(.decorative)")).toBeVisible();
  await expect(page.locator(".sea-scene:not(.decorative)")).toHaveAttribute("data-ready", "true");
  await page.clock.runFor(5200);
  await page.getByTestId("typing-area").focus();
}
async function typeNext(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    const key = await page.getByTestId("next-key").innerText();
    await page.keyboard.type(key === "␣" ? " " : key);
  }
}
async function sessions(page: Page) {
  return page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key)!).profiles.flatMap(
        (p: { sessions: unknown[] }) => p.sessions,
      ).length,
    KEY,
  );
}
test("development server starts React without CSP or refresh errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:5174/");
  await expect(
    page.getByRole("button", { name: "船長をつくる", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "船長をつくる", exact: true }).click();
  await page.getByLabel("ニックネーム").fill("みなと");
  await page.getByRole("button", { name: "この船長ではじめる" }).click();
  await expect(page.getByText("こんにちは、みなと船長。")).toBeVisible();
  expect(errors).toEqual([]);
});
test("profile → cast → full practice → result → collection, no external requests, persists without duplication", async ({
  page,
  context,
}) => {
  const requests: string[] = [],
    errors: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install();
  await createProfile(page);
  await start(page);
  await typeNext(page, 20);
  await expect(page.getByText("巻き取りポイント").first()).toBeVisible();
  await expect(page.getByTestId("typing-area")).toContainText("JP1");
  await page.screenshot({ path: "test-results/game-1365.png", fullPage: true });
  await page.clock.fastForward(31000);
  await expect(
    page.getByRole("heading", { name: "今回のきろく" }),
  ).not.toBeVisible();
  await page.clock.runFor(4000);
  await expect(
    page.getByRole("heading", { name: "今回のきろく" }),
  ).toBeVisible();
  await expect(page.getByText("このブラウザに保存しました")).toBeVisible();
  expect(await sessions(page)).toBe(1);
  await page.getByRole("button", { name: "図鑑を見る" }).click();
  await page.getByRole('combobox', { name: '捕獲状況', exact: true }).selectOption('caught');
  await expect(page.getByRole("button", { name: /の詳細/ })).toHaveCount(1);
  await page.getByRole("button", { name: /の詳細/ }).click();
  await expect(page.getByRole("dialog")).toContainText("自己最大");
  await page.getByRole("button", { name: "閉じる" }).click();
  await page.reload();
  expect(await sessions(page)).toBe(1);
  const state = await context.storageState();
  const restored = await context.browser()!.newContext({ storageState: state });
  const reopened = await restored.newPage();
  await reopened.goto("./");
  await expect(reopened.getByText("こんにちは、うみまる船長。")).toBeVisible();
  expect(await sessions(reopened)).toBe(1);
  await restored.close();
  expect(
    requests.every((url) => new URL(url).origin === "http://127.0.0.1:4173"),
  ).toBe(true);
  expect(requests.some((url) => url.endsWith(".wav"))).toBe(true);
  expect(errors).toEqual([]);
});
for (const duration of [30, 60, 90])
  test(`${duration} seconds runs until its deadline and saves once`, async ({
    page,
  }) => {
    await page.clock.install();
    await createProfile(page);
    await start(page, duration);
    await typeNext(page, 2);
    await page.clock.fastForward((duration - 2) * 1000);
    await expect(page.getByTestId("typing-area")).toBeVisible();
    expect(await sessions(page)).toBe(0);
    await page.clock.fastForward(5000);
    await page.clock.runFor(4000);
    await expect(
      page.getByRole("heading", { name: "今回のきろく" }),
    ).toBeVisible();
    expect(await sessions(page)).toBe(1);
    await page.clock.fastForward(10000);
    expect(await sessions(page)).toBe(1);
  });
test("pause excludes time, ignored keys, abort never stores a run", async ({
  page,
}) => {
  await page.clock.install();
  await createProfile(page);
  await start(page);
  await typeNext(page, 3);
  await page.keyboard.down("a");
  await page.keyboard.down("a");
  await page.keyboard.up("a");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Control+a");
  await page.getByRole("button", { name: "一時停止", exact: true }).click();
  const remaining = await page.getByTestId("remaining-time").innerText();
  await page.clock.fastForward(70000);
  expect(await page.getByTestId("remaining-time").innerText()).toBe(remaining);
  await page.getByRole("button", { name: "つづける" }).click();
  // Include the next RAF after the one-second boundary before reading the HUD.
  await page.clock.runFor(1100);
  expect(Number(await page.getByTestId("remaining-time").innerText())).toBe(
    Number(remaining) - 1,
  );
  await page.getByRole("button", { name: "一時停止", exact: true }).click();
  await page
    .getByRole("button", { name: "中断して戻る（記録しない）" })
    .click();
  expect(await sessions(page)).toBe(0);
  await expect(
    page.getByRole("heading", { name: "今日は、どの海へ？" }),
  ).toBeVisible();
});
test("window blur auto-pauses and requires explicit resume", async ({
  page,
}) => {
  await page.clock.install();
  await createProfile(page);
  await start(page);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(
    page.getByRole("dialog", { name: "ひと休みしよう" }),
  ).toBeVisible();
  const remaining = await page.getByTestId("remaining-time").innerText();
  await page.clock.fastForward(60000);
  expect(await page.getByTestId("remaining-time").innerText()).toBe(remaining);
  await page.getByRole("button", { name: "つづける" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
});
test("high speed English spaces/punctuation keep every key, paste and IME do not count", async ({
  page,
}) => {
  await page.clock.install();
  await createProfile(page);
  await start(page, 30, "English 3 英文");
  const area = page.getByTestId("typing-area");
  await area.evaluate((el) => {
    const data = new DataTransfer();
    data.setData("text/plain", "fish");
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await area.dispatchEvent("keydown", { key: "a", isComposing: true });
  let count = 0;
  for (let i = 0; i < 10; i++) {
    const text = await page.getByTestId("question").innerText();
    count += text.length;
    await page.keyboard.type(text, { delay: 0 });
  }
  await page.clock.fastForward(31000);
  await page.clock.runFor(4000);
  await expect(
    page.getByRole("heading", { name: "今回のきろく" }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).profiles[0].sessions[0],
    KEY,
  );
  expect(saved.correct).toBe(count);
  expect(saved.incorrect).toBe(0);
  expect(saved.maxCombo).toBe(10);
  expect(saved.comboUnit).toBe("question");
  expect(saved.points).toBe(count + 5);
});
test("profile settings, history, collection stay independent; deletions require confirmation", async ({
  page,
}) => {
  await page.clock.install();
  await createProfile(page, "いち");
  await start(page);
  await typeNext(page, 1);
  await page.clock.fastForward(31000);
  await page.clock.runFor(4000);
  await page.getByRole("button", { name: "設定", exact: true }).click();
  await page.getByLabel("画面にキーボードを表示").uncheck();
  await expect(page.getByLabel("画面にキーボードを表示")).not.toBeChecked();
  await page
    .getByRole("combobox", { name: "キーボード配列", exact: true })
    .selectOption("US");
  await page.getByLabel("ミュート", { exact: false }).first().check();
  await page.getByRole("button", { name: /いち.*⌄/ }).click();
  await page.getByRole("button", { name: "船長をつくる", exact: true }).click();
  await page.getByLabel("ニックネーム").fill("に");
  await page.getByRole("button", { name: "この船長ではじめる" }).click();
  await page.getByRole("button", { name: "成長記録", exact: true }).click();
  await expect(page.getByText("はじめの一歩は、ここから。")).toBeVisible();
  await page.getByRole("button", { name: "設定", exact: true }).click();
  await expect(page.getByLabel("画面にキーボードを表示")).toBeChecked();
  await expect(
    page.getByRole("combobox", { name: "キーボード配列", exact: true }),
  ).toHaveValue("JIS");
  await page
    .getByRole("button", { name: "この船長を削除", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("に");
  await page.getByRole("button", { name: "キャンセル" }).click();
  await expect(
    page.getByRole("heading", { name: "設定", exact: true }),
  ).toBeVisible();
});
test("two tabs refuse stale overwrite", async ({ page, context }) => {
  await createProfile(page);
  const tab = await context.newPage();
  await tab.goto("./");
  await page.getByRole("button", { name: "設定", exact: true }).click();
  await page.getByLabel("画面にキーボードを表示").uncheck();
  await expect(tab.getByRole("alert")).toContainText("別のタブ");
  await expect(
    tab.getByRole("button", { name: "釣りにでかける" }),
  ).toBeDisabled();
  await tab.close();
});
test("quota error retains result and retry stores it exactly once", async ({
  page,
}) => {
  await page.clock.install();
  await createProfile(page);
  await start(page);
  await typeNext(page, 3);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Object.defineProperty(window, "restoreTestStorage", {
      value: () => {
        Storage.prototype.setItem = original;
      },
      configurable: true,
    });
    Storage.prototype.setItem = function () {
      throw new DOMException("test quota", "QuotaExceededError");
    };
  });
  await page.clock.fastForward(31000);
  await page.clock.runFor(4000);
  await expect(page.getByRole("alert")).toContainText("保存容量");
  await expect(
    page.getByText("この結果はまだ保存できていません", { exact: true }),
  ).toBeVisible();
  expect(await sessions(page)).toBe(0);
  await page.evaluate(() => {
    (
      window as unknown as { restoreTestStorage: () => void }
    ).restoreTestStorage();
  });
  await page.getByRole("button", { name: "保存を再試行" }).click();
  await expect(page.getByText("このブラウザに保存しました")).toBeVisible();
  expect(await sessions(page)).toBe(1);
  await page.reload();
  expect(await sessions(page)).toBe(1);
});
test("damaged storage is reported and never silently initialized", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate((key) => localStorage.setItem(key, "{damaged"), KEY);
  await page.reload();
  await expect(page.getByRole("alert")).toContainText(
    "元のデータは消していません",
  );
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe(
    "{damaged",
  );
  await page.getByRole("button", { name: "確認して初期化する" }).click();
  await expect(page.getByRole("dialog")).toContainText("元には戻せません");
  await page.getByRole("button", { name: "キャンセル" }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe(
    "{damaged",
  );
});
test("audio failure does not block typing or timer", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "Audio", {
      value: function () {
        throw new Error("test decoder unavailable");
      },
    });
  });
  await page.clock.install();
  await createProfile(page);
  await start(page);
  await typeNext(page, 12);
  await page.clock.fastForward(31000);
  await page.clock.runFor(4000);
  await expect(
    page.getByRole("heading", { name: "今回のきろく" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      (key) =>
        JSON.parse(localStorage.getItem(key)!).profiles[0].sessions[0].correct,
      KEY,
    ),
  ).toBe(12);
  expect(errors).toEqual([]);
});
test("actual browser restart preserves completed history", async () => {
  const directory = await mkdtemp(join(tmpdir(), "typing-fishing-browser-"));
  let browserContext = await chromium.launchPersistentContext(directory, {
    channel: "chrome",
    headless: true,
    baseURL: "http://127.0.0.1:4173/ocean/",
  });
  try {
    let page = browserContext.pages()[0];
    await page.clock.install();
    await createProfile(page, "ほし");
    await start(page);
    await typeNext(page, 1);
    await page.clock.fastForward(31000);
    await page.clock.runFor(4000);
    await expect(page.getByText("このブラウザに保存しました")).toBeVisible();
    await browserContext.close();
    browserContext = await chromium.launchPersistentContext(directory, {
      channel: "chrome",
      headless: true,
      baseURL: "http://127.0.0.1:4173/ocean/",
    });
    page = browserContext.pages()[0];
    await page.goto("./");
    await expect(page.getByText("こんにちは、ほし船長。")).toBeVisible();
    expect(await sessions(page)).toBe(1);
  } finally {
    await browserContext.close();
    await rm(directory, { recursive: true, force: true });
  }
});
test("tablet gameplay, guide toggle, US layout and independent sound controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1100 });
  await page.clock.install();
  await createProfile(page);
  await page.getByRole("button", { name: "設定", exact: true }).click();
  const ambient = page.getByRole("slider", { name: /環境音/ }),
    effects = page.getByRole("slider", { name: /効果音/ });
  await ambient.focus();
  await page.keyboard.press("End");
  await expect(ambient).toHaveValue("1");
  await expect(effects).toBeEnabled();
  await effects.focus();
  await page.keyboard.press("Home");
  await expect(effects).toHaveValue("0");
  await page.getByRole("checkbox", { name: "環境音をミュート" }).check();
  await expect(
    page.getByRole("checkbox", { name: "効果音をミュート" }),
  ).not.toBeChecked();
  await page.getByRole("checkbox", { name: "効果音をミュート" }).check();
  await page
    .getByRole("combobox", { name: "キーボード配列", exact: true })
    .selectOption("US");
  await page.getByLabel("画面にキーボードを表示").uncheck();
  await page.getByRole("button", { name: "ホーム", exact: true }).click();
  await start(page);
  await expect(page.locator(".keyboard-guide")).toHaveCount(0);
  await typeNext(page, 8);
  await page.getByRole("button", { name: "一時停止", exact: true }).click();
  await page
    .getByRole("button", { name: "中断して戻る（記録しない）" })
    .click();
  await page.getByRole("button", { name: "設定", exact: true }).click();
  await page.getByLabel("画面にキーボードを表示").check();
  await page.getByRole("button", { name: "ホーム", exact: true }).click();
  await start(page);
  await expect(page.locator(".keyboard-guide")).toContainText("US配列");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "test-results/game-768.png", fullPage: true });
  expect(await sessions(page)).toBe(0);
});
test("reduced motion keeps supplied title artwork static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  expect(
    await page
      .locator(".title-art")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});
for (const width of [1365, 1024, 768, 390])
  test(`layout at ${width}px, keyboard navigation, subpath assets`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("./");
    const failures: string[] = [];
    page.on("response", (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });
    await page
      .getByRole("button", { name: "船長をつくる", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("ニックネーム")).toBeFocused();
    await page.keyboard.type("そら");
    await page.getByRole("button", { name: "この船長ではじめる" }).click();
    await page.getByRole("button", { name: "魚図鑑", exact: true }).click();
    await expect(page.locator(".fish-card")).toHaveCount(fishData.length);await expect(page.getByTestId("pixel-fish-artwork")).toHaveCount(0);
    await page.getByRole("combobox", {name:"捕獲状況",exact:true}).selectOption("unknown");
    await expect(page.locator(".fish-card")).toHaveCount(fishData.length);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/encyclopedia-${width}.png`,
      fullPage: false,
    });
    await page.getByRole("button", { name: "ホーム", exact: true }).click();
    await page.screenshot({
      path: `test-results/home-${width}.png`,
      fullPage: true,
    });
    expect(failures).toEqual([]);
  });
