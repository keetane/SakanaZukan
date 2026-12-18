import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Artwork, SourceCredit } from "../../src/features/credits/assets";
import type { Fish, PlayerProfile, PlaySession, SaveData } from "../../src/types";
const { artworks, sources }: { artworks: Artwork[]; sources: SourceCredit[] } = JSON.parse(readFileSync("src/data/assetCredits.json", "utf8"));
const pixels=JSON.parse(readFileSync("src/data/encyclopediaPixelFrames.json","utf8")) as {fishId:string;localPath:string;viewport:number[];no:number;generated?:boolean}[];
const photoCount = artworks.filter(a => a.mediaType === "photo").length;
const illustrationCount = artworks.length - photoCount;
const uiText = (element: HTMLElement | SVGElement) => { const copy = element.cloneNode(true) as HTMLElement; copy.querySelectorAll("[data-credit-identity]").forEach(e => e.remove()); return copy.innerText ?? copy.textContent ?? ""; };
const fish: Fish[] = JSON.parse(readFileSync("src/data/fish.json", "utf8"));
const fishById = new Map(fish.map(f => [f.id, f]));
const settings = JSON.parse(readFileSync("src/data/settings.json", "utf8")).defaultSettings;
const KEY = "typing-fishing.save";
function fixture(): SaveData {
  const profile: PlayerProfile = { id: "art-test-profile", name: "Art review", iconId: "whale", createdAt: "2026-12-03T09:00:00.000Z", settings, unlockedSpotIds: ["pier"], sessions: [] };
  profile.sessions = artworks.map((a, i): PlaySession => ({
    id: `art-review-${i}`, endedAt: "2026-12-03T09:00:00.000Z", localDate: "2026-12-03",
    spotId: "pier", levelId: "JP1", durationSeconds: 30, mode: "normal",
    accuracy: 100, cpm: 2, normalizedScore: 2, correct: 1, incorrect: 0,
    maxCombo: 1, points: 1, catchRank: 1,
    catch: { fishId: a.fishId, lengthCm: 25, weightKg: 0.5 }, keyStats: { a: { correct: 1, incorrect: 0 } },
  }));
  return { schemaVersion: 1, revision: 0, language: "ja", activeProfileId: profile.id, profiles: [profile] };
}
test("credits available before profile creation in both languages, with no requests to source websites", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", req => requests.push(req.url()));
  await page.goto("./");
  await expect(page.getByTestId("asset-status")).toHaveCount(0);
  const before = await page.evaluate(key => localStorage.getItem(key), KEY);
  await page.getByRole("button", { name: "素材・出典・ライセンス", exact: true }).click();
  await expect(page.getByRole("heading", { name: "素材・出典・ライセンス", exact: true })).toBeFocused();
  await expect(page.locator(".source-record").getByText("京都大学理学研究科（生物科学図書室）")).toBeVisible();
  await expect(page.getByText(`写真${photoCount}種・イラスト${illustrationCount}種／仮素材${fish.length - artworks.length}種。`)).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), KEY)).toBe(before);
  await page.getByText("同梱画像の一覧（魚名を伏せて表示）", { exact: true }).click();
  await expect(page.locator(".artwork-inventory li")).toHaveCount(artworks.length);
  // A fish name such as ブリ is also a substring of パブリックドメイン.
  for (const a of artworks) await expect(page.locator("main").getByText(fishById.get(a.fishId)!.name, { exact: true })).toHaveCount(0);
  await expect(page.getByTestId("historical-artwork")).toHaveCount(0);
  for (const link of await page.locator("main a").all()) {
    await expect(link).toHaveAttribute("href", /^(https:\/\/|\.\/((GAME_RIGHTS|THIRD_PARTY_NOTICES)\.txt|ATTRIBUTIONS\.json)$)/);
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
  }
  await page.getByTestId("language-switch").first().selectOption("en");
  await expect(page.getByRole("heading", { name: "Sources & licenses", exact: true })).toBeVisible();
  await expect(page.getByTestId('game-rights')).toContainText('Game license: none');
  await expect(page.getByTestId('game-rights')).toContainText('does not restrict their reuse');
  const standalone=await page.request.get('./THIRD_PARTY_NOTICES.txt');expect(standalone.status()).toBe(200);expect(await standalone.text()).toContain(artworks[0].creator!);
  await expect(page.locator(".source-record")).toHaveCount(sources.length);
  for (const source of sources) await expect(page.locator(".source-record")).toContainText([source.title]);
  await page.getByText("react 19.2.0 · MIT", { exact: true }).click();
  await expect(page.locator("pre").first()).toContainText("Copyright (c) Meta Platforms, Inc. and affiliates.");
  await expect(page.locator("pre").first()).toContainText("Permission is hereby granted");
  expect(await page.locator("main").evaluate(uiText)).not.toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
  expect(requests.every(url => new URL(url).origin === "http://127.0.0.1:4173")).toBe(true);
  await page.screenshot({ path: "test-results/credits-en.png", fullPage: true });
});

for (const width of [1365, 390]) test(`all provided pixel illustrations, source details and hidden uncaught species at ${width}px`, async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width, height: 1000 });
  const save = fixture();
  const errors: string[] = [], requests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", req => requests.push(req.url()));
  await page.goto("./");
  await page.evaluate(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), { key: KEY, data: save });
  await page.reload();
  await page.getByRole("button", { name: "魚図鑑", exact: true }).click();
  await expect(page.locator(".fish-card.known")).toHaveCount(artworks.length);
  await expect(page.locator(".fish-card.unknown:disabled")).toHaveCount(fish.length - artworks.length);
  await expect(page.locator(".fish-card.unknown svg")).toHaveCount(0);
  await expect(page.locator(".fish-card.known .asset-mini")).toHaveCount(0);
  await expect(page.locator(".fish-card.known svg")).toHaveCount(artworks.length);
  await page.screenshot({ path: `test-results/illustrations-${width}.png`, fullPage: true });
  for (const artwork of artworks) {
    const fish = fishById.get(artwork.fishId)!;
    const sprite=pixels.find(p=>p.fishId===artwork.fishId)!;
    await page.getByRole("button", { name: `${fish.name}の詳細`, exact: true }).click();
    const dialog = page.locator(".fish-detail-modal");
    await expect(dialog.getByTestId("pixel-fish-artwork")).toHaveAttribute("data-source-frame", sprite.viewport.join(" "));
    await expect(dialog.locator("svg.pixel-species-art image")).toHaveAttribute("href", `./${sprite.localPath}`);
    if (width === 1365) await dialog.getByTestId("pixel-fish-artwork").screenshot({ path: `test-results/artwork-${fish.id}.png` });
    await expect(dialog.locator(".artwork-credit")).toHaveCount(0);
    await dialog.getByRole("button", { name: "ドット絵の出典", exact: true }).click();
    const sourceDialog = page.locator(".artwork-source-modal");
    await expect(sourceDialog.locator(".artwork-credit")).toContainText(sprite.generated ? "OpenAI image_gen" : "SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex");
    await expect(sourceDialog.locator(".artwork-credit")).toContainText(`対応番号 ${String(sprite.no).padStart(3,"0")}`);
    await expect(sourceDialog.locator(".artwork-credit a").last()).toHaveAttribute("href", "./ATTRIBUTIONS.json");
    await sourceDialog.getByRole("button", { name: "閉じる", exact: true }).click();
    if (fish.id === "pagrus-major") await page.screenshot({ path: `test-results/madai-detail-${width}.png` });
    await page.getByRole("button", { name: "閉じる", exact: true }).click();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const after = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), KEY);
  expect(after).toEqual(save);
  expect(requests.some(url => /\/assets\/fish\/.*\.(jpe?g|png|gif)(?:\?|$)/i.test(url))).toBe(true);
  for (const a of pixels) {
    const response = await page.request.get(a.localPath);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe(a.localPath.endsWith(".png") ? "image/png" : a.localPath.endsWith(".gif") ? "image/gif" : "image/jpeg");
  }
  await page.getByRole("button", { name: "素材・出典・ライセンス", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/credits-ja-${width}.png`, fullPage: true });
  expect(errors).toEqual([]);
  expect(requests.every(url => new URL(url).origin === "http://127.0.0.1:4173")).toBe(true);
});

for (const width of [1365, 390]) test(`a completed catch shows compact source popup beside its name at ${width}px in both languages`, async ({ page }) => {
  await page.setViewportSize({width,height:1000});
  const errors: string[] = [], requests: string[] = [];
  page.on("pageerror", e => errors.push(e.message));page.on("request", r => requests.push(r.url()));
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.clock.install();
  await page.goto("./");
  await page.getByRole("button", { name: "船長をつくる", exact: true }).click();
  await page.getByLabel("ニックネーム").fill("Reef");
  await page.getByRole("button", { name: "この船長ではじめる", exact: true }).click();
  await page.getByRole("button", { name: "釣りにでかける", exact: true }).click();
  await page.getByRole("button", { name: "30秒", exact: true }).click();
  await page.getByRole("button", { name: "釣りをはじめる", exact: true }).click();
  const gate=page.getByRole("button",{name:"キーボードでプレイする",exact:true});if(await gate.isVisible())await gate.click();
  await expect(page.locator(".sea-scene:not(.decorative)")).toBeVisible();
  await expect(page.locator(".sea-scene:not(.decorative)")).toHaveAttribute("data-ready", "true");
  await page.clock.runFor(5200);
  await page.getByTestId("typing-area").focus();
  await page.keyboard.type(await page.getByTestId("next-key").innerText());
  await page.clock.fastForward(31000);
  await page.clock.runFor(4000);
  await expect(page.getByRole("heading", { name: "今回のきろく", exact: true })).toBeVisible();
  const caughtId = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).profiles[0].sessions[0].catch.fishId, KEY);
  const artwork = artworks.find(a => a.fishId === caughtId)!;
  const source = sources.find(s => s.id === artwork.sourceId)!;
  await expect(page.getByText("このブラウザに保存しました", {exact:true})).toBeVisible();
  const sessions = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).profiles[0].sessions, KEY);
  const card = page.locator(".catch-card");
  for (const language of ["ja", "en"] as const) {
    if (language === "en") await page.getByTestId("language-switch").first().selectOption("en");
    const button = card.getByRole("button", {name:language === "ja" ? "出典" : "Source",exact:true});
    await expect(card.locator(".artwork-credit")).toHaveCount(0);
    await expect(card.getByTestId("pixel-fish-artwork")).toBeVisible();
    const heading = await card.getByRole("heading", {level:2}).boundingBox(), box = await button.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(heading!.x + heading!.width);
    expect(Math.abs(box!.y + box!.height/2 - heading!.y - heading!.height/2)).toBeLessThan(3);
    await page.screenshot({path:`test-results/catch-source-compact-${language}-${width}.png`});
    await button.focus();await page.keyboard.press("Enter");
    const dialog = page.locator(".artwork-source-modal");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".artwork-credit")).toContainText("SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex");
    await expect(dialog.locator(".artwork-credit")).toContainText("UNLICENSED");
    await expect(dialog.locator(".artwork-credit a").last()).toHaveAttribute("href","./ATTRIBUTIONS.json");
    for (const link of await dialog.locator("a").all()) {
      await expect(link).toHaveAttribute("rel","noopener noreferrer");
      await expect(link).toHaveAttribute("referrerpolicy","no-referrer");
    }
    for(let i=0;i<10;i++){await page.keyboard.press(i<7?"Tab":"Shift+Tab");expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);}
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await page.screenshot({path:`test-results/catch-source-popup-${language}-${width}.png`});
    await page.keyboard.press("Escape");await expect(dialog).toHaveCount(0);await expect(button).toBeFocused();
    await button.click();await dialog.getByRole("button",{name:language==="ja"?"閉じる":"Close",exact:true}).click();await expect(dialog).toHaveCount(0);await expect(button).toBeFocused();
    expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].sessions,KEY)).toEqual(sessions);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(errors).toEqual([]);expect(requests.every(url=>new URL(url).origin==="http://127.0.0.1:4173")).toBe(true);
});

for (const width of [1365, 390]) test(`a new player can actually see the bundled fish without changing catches at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1000 });
  const requests: string[] = [], errors: string[] = [];
  page.on("request", req => requests.push(req.url()));
  page.on("pageerror", error => errors.push(error.message));
  // Follow the ordinary new-player flow: no pre-populated catches.
  await page.goto("./");
  await page.getByRole("button", { name: "船長をつくる", exact: true }).click();
  await page.getByLabel("ニックネーム").fill("図鑑の確認");
  await page.getByRole("button", { name: "この船長ではじめる", exact: true }).click();
  await expect(page.getByText("こんにちは、図鑑の確認船長。", { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), KEY)).not.toBeNull();
  const before = await page.evaluate(key => localStorage.getItem(key), KEY);
  await page.getByRole("button", { name: "魚図鑑", exact: true }).click();
  await expect(page.locator(".fish-card")).toHaveCount(fish.length);await expect(page.getByTestId("pixel-fish-artwork")).toHaveCount(0);await expect(page.getByTestId("locked-fish-image")).toHaveCount(fish.length);
  await expect(page.locator(".collection-view-control, .collection-art-credits")).toHaveCount(0);
  await page.getByRole("combobox", {name:"捕獲状況",exact:true}).selectOption("unknown");
  const preview = page.locator(".fish-grid");
  await expect(preview.locator(".fish-card")).toHaveCount(fish.length);
  const decoded = await preview.locator("svg image").evaluateAll(async images => Promise.all(images.map(async element => {
    const image = new Image(); image.src = element.getAttribute("href")!;
    await image.decode(); return image.naturalWidth > 0 && image.naturalHeight > 0;
  })));
  expect(decoded.every(Boolean)).toBe(true);
  await expect(preview.getByRole("button", { name: "ヒトデの詳細", exact: true })).toBeVisible();
  await expect(preview.getByRole("button", { name: "ヒトデの詳細", exact: true })).toBeInViewport({ ratio: 0.9 });
  await preview.getByRole("button", {name:"ヒトデの詳細",exact:true}).click();
  const detail = page.locator(".fish-detail-modal");
  await expect(detail.getByTestId("pixel-fish-artwork")).toHaveAttribute("aria-label", "ヒトデ · ドット絵");
  await expect(detail.getByTestId("historical-artwork")).toHaveAttribute("aria-label", "ヒトデ · 写真");
  await expect(detail.getByRole("button", {name:"画像を拡大",exact:true})).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(".collection-total")).toContainText("0");
  expect(await page.evaluate(key => localStorage.getItem(key), KEY)).toBe(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/preview-new-player-${width}.png`, fullPage: false });
  await expect(preview.locator(".artwork-credit,details")).toHaveCount(0);
  await expect(preview.locator(".fish-card strong")).toHaveCount(fish.length);
  await page.getByTestId("language-switch").first().selectOption("en");
  await expect(preview.getByRole("button", { name: "Details for Northern Pacific sea star", exact: true })).toBeVisible();
  expect(await preview.evaluate(uiText)).not.toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u);
  await page.getByRole("combobox", {name:"Discovery status",exact:true}).selectOption("all");
  await expect(preview.locator(".fish-card")).toHaveCount(fish.length);await expect(preview.getByTestId("pixel-fish-artwork")).toHaveCount(0);await expect(preview.getByTestId("locked-fish-image")).toHaveCount(fish.length);
  expect((await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), KEY)).profiles[0].sessions).toEqual([]);
  expect(errors).toEqual([]);
  expect(requests.every(url => new URL(url).origin === "http://127.0.0.1:4173")).toBe(true);
});

for (const width of [1365, 390]) for (const language of ["ja", "en"] as const) test(`fish detail credits preserve navigation at ${width}px in ${language}`, async ({ page }) => {
  await page.setViewportSize({width,height:1000});
  const save=fixture();save.language=language;save.profiles[0].settings={...save.profiles[0].settings,language};
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto('./');await page.evaluate(({key,data})=>localStorage.setItem(key,JSON.stringify(data)),{key:KEY,data:save});await page.reload();
  const ja=language==='ja';await page.getByRole('button',{name:ja?'魚図鑑':'Collection',exact:true}).click();
  const name=ja?'マダイ':'Red seabream',card=page.getByRole('button',{name:ja?`${name}の詳細`:`Details for ${name}`,exact:true});await card.click();
  const detail=page.locator('.fish-detail-modal');await expect(detail.locator('.comparison-image')).toHaveCount(2);await expect(detail.getByRole('button',{name:ja?'画像を拡大':'Enlarge image',exact:true})).toHaveCount(0);
  for(const nextWidth of [width,320,width]){await page.setViewportSize({width:nextWidth,height:1000});expect(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);}
  const sourceButton=detail.getByRole('button',{name:ja?'ドット絵の出典':'Source for Pixel art',exact:true});await sourceButton.focus();await page.keyboard.press('Enter');
  const source=page.locator('.artwork-source-modal');await expect(source).toBeVisible();await expect(source).toContainText('UNLICENSED');
  for(let i=0;i<12;i++){await page.keyboard.press(i<8?'Tab':'Shift+Tab');expect(await source.evaluate(el=>el.contains(document.activeElement))).toBe(true);}
  await page.keyboard.press('Escape');await expect(source).toHaveCount(0);await expect(sourceButton).toBeFocused();
  const photoSource=detail.getByRole('button',{name:ja?'写真の出典':'Source for Photograph',exact:true});await photoSource.click();await expect(source.locator('.artwork-credit')).toBeVisible();await expect(source).not.toContainText('SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex');await page.keyboard.press('Escape');await expect(photoSource).toBeFocused();
  await page.keyboard.press('Escape');await expect(detail).toHaveCount(0);await expect(card).toBeFocused();
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),KEY)).toEqual(save);expect(errors).toEqual([]);expect(requests.every(url=>new URL(url).origin==='http://127.0.0.1:4173')).toBe(true);
});
