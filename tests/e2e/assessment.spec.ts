import { test, expect, type Page } from "@playwright/test";
const KEY = "typing-fishing.save";
async function setup(page: Page, language: "ja" | "en" = "ja", track: "ja" | "en" = language) {
  await page.clock.install(); await page.goto("./");
  if (language === "en") await page.getByTestId("language-switch").first().selectOption("en");
  await page.getByRole("button", { name: language === "ja" ? "船長をつくる" : "Create a captain", exact: true }).click();
  await page.getByLabel(language === "ja" ? "ニックネーム" : "Nickname").fill("LevelReview");
  await page.getByRole("button", { name: language === "ja" ? "この船長ではじめる" : "Start with this captain", exact: true }).click();
  await page.getByRole("button", { name: language === "ja" ? "釣りにでかける" : "Go fishing", exact: true }).click();
  await page.getByRole("radio", { name: language === "ja" ? /レベル測定/ : /Level assessment/ }).check();
  await page.getByLabel(language === "ja" ? "問題の言語" : "Question language", { exact: true }).selectOption(track);
}
async function start(page: Page, language: "ja" | "en" = "ja") {
  await page.getByRole("button", { name: language === "ja" ? "レベル測定をはじめる" : "Start level assessment", exact: true }).click();
  const keyboard = page.getByRole("button", { name: language === "ja" ? "キーボードでプレイする" : "Play with a keyboard", exact: true });
  if (await keyboard.isVisible()) await keyboard.click();
  await expect(page.getByTestId("assessment-ready")).toBeVisible();
  await expect(page.getByTestId("assessment-input")).toBeFocused();
  await expect(page.locator(".immersive-scene")).toHaveAttribute("data-renderer","3d");
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
}
async function type(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    const key = await page.getByTestId("assessment-next-key").innerText();
    await page.keyboard.type(key === "␣" ? " " : key);
  }
}

async function answer(page: Page, correct = true) {
  const before = await page.getByTestId("assessment-answered").innerText();
  if (!correct) {
    const next=await page.getByTestId("assessment-next-key").innerText();
    const question=await page.getByTestId("assessment-question").innerText();
    const level=await page.getByTestId("assessment-level").getAttribute("data-level-id");
    await page.keyboard.type(next === "z" ? "q" : "z");
    await expect(page.getByTestId("assessment-answered")).toHaveText(before);
    await expect(page.getByTestId("assessment-question")).toHaveText(question);
    await expect(page.getByTestId("assessment-next-key")).toHaveText(next);
    await expect(page.getByTestId("assessment-level")).toHaveAttribute("data-level-id",level!);
    await expect(page.getByTestId("assessment-mistake")).toBeVisible();
  }
  for (let i=0;i<300;i++) {
    await type(page,1);
    if (await page.getByTestId("assessment-answered").innerText() !== before) {
      await expect(page.getByTestId("assessment-mistake")).toHaveCount(0);
      return;
    }
  }
  throw Error("question did not finish");
}
async function end(page: Page) { await page.clock.fastForward(91000); await page.clock.runFor(200); }
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), KEY);
async function stableTwo(page: Page) {
  await answer(page); await answer(page);
  for(let i=0;i<3;i++) { await answer(page,false); await answer(page); }
}
for(const language of ["ja","en"] as const) test(`per-question up/down, stable median, remembered result and reload in ${language}`,async({page})=>{
  const requests:string[]=[],errors:string[]=[];
  page.on("request",r=>requests.push(r.url()));page.on("pageerror",e=>errors.push(e.message));
  await setup(page,language);
  await page.getByRole("button",{name: language==="ja"?"60秒":"60s",exact:true}).click();
  await page.screenshot({path:`test-results/adaptive-setup-${language}.png`,fullPage:true});
  await start(page,language);
  const prefix=language==="ja"?"JP":"EN";
  await expect(page.getByTestId("assessment-level")).toHaveAttribute("data-level-id",prefix+"1");
  await answer(page); await expect(page.getByTestId("assessment-level")).toHaveAttribute("data-level-id",prefix+"2");
  await page.clock.runFor(1100);
  await answer(page,false); await expect(page.getByTestId("assessment-level")).toHaveAttribute("data-level-id",prefix+"1");
  await expect(page.getByTestId("assessment-time")).toHaveText("59");
  await stableTwo(page);
  await page.screenshot({path:`test-results/adaptive-playing-${language}.png`,fullPage:true});
  await end(page);
  await expect(page.getByTestId("recommended-level")).toHaveAttribute("data-level-id",prefix+"2");
  await expect(page.getByText(language==="ja"?"このブラウザに保存しました":"Saved in this browser",{exact:true})).toBeVisible();
  const p=(await saved(page)).profiles[0]; expect(p.lastLevelId).toBe(prefix+"2"); expect(p.assessments).toHaveLength(1); expect(p.assessments[0].criteria.version).toBe(4); expect(p.assessments[0].responses.slice(0,2)).toEqual([{levelId:prefix+"1",outcome:"correct"},{levelId:prefix+"2",outcome:"incorrect"}]); expect(p.sessions).toEqual([]);expect(p.unlockedSpotIds).toEqual(["pier"]);
  await page.screenshot({path:`test-results/adaptive-result-${language}.png`,fullPage:true});
  await page.getByRole("button",{name:language==="ja"?"おすすめレベルで練習する":"Practice at the suggested level",exact:true}).click();
  await expect(page.locator('.level-card[aria-pressed="true"]')).toContainText(language==="ja"?"Lv.2":"English 2");
  await page.reload(); await page.getByRole("button",{name:language==="ja"?"釣りにでかける":"Go fishing",exact:true}).click();
  await expect(page.locator('.level-card[aria-pressed="true"]')).toContainText(language==="ja"?"Lv.2":"English 2");
  await page.getByRole("button",{name:language==="ja"?"成長記録":"Progress",exact:true}).click();
  await expect(page.locator(".assessment-history li")).toHaveCount(1);
  expect((await saved(page)).profiles[0].assessments).toEqual(p.assessments);
  expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==="http://127.0.0.1:4173")).toBe(true);
});
test("first input starts one timer, idle/ignored keys never start it; mobile retry starts at 1",async({page})=>{
  await page.setViewportSize({width:390,height:1000});await setup(page);await start(page);
  await page.clock.fastForward(120000);await page.clock.runFor(200);
  await expect(page.getByTestId("assessment-time")).toHaveText("60");await expect(page.getByTestId("assessment-ready")).toBeVisible();
  await page.keyboard.press("Shift");await page.keyboard.press("ArrowLeft");
  await page.getByTestId("assessment-input").dispatchEvent("keydown",{key:"a",repeat:true});
  await page.getByTestId("assessment-input").dispatchEvent("keydown",{key:"a",isComposing:true});await page.getByTestId("assessment-input").dispatchEvent("paste");
  await expect(page.getByTestId("assessment-ready")).toBeVisible();
  await answer(page);await page.clock.runFor(1100);await expect(page.getByTestId("assessment-time")).toHaveText("59");await end(page);
  await expect(page.getByTestId("recommended-level")).toHaveText("今回は判定できませんでした");
  expect((await saved(page)).profiles[0].lastLevelId).toBeUndefined();
  await page.screenshot({path:"test-results/adaptive-mobile-result.png",fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole("button",{name:"もう一度測る",exact:true}).click();await page.clock.fastForward(100000);
  await expect(page.getByTestId("assessment-ready")).toBeVisible();await expect(page.getByTestId("assessment-time")).toHaveText("60");await expect(page.getByTestId("assessment-level")).toHaveAttribute("data-level-id","JP1");
  await answer(page);await end(page);await expect.poll(async()=>(await saved(page)).profiles[0].assessments.length).toBe(2);
});
test("blur pauses waiting and typing, resume retains time and abort saves no measurement",async({page})=>{
  await setup(page);await start(page);await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  await expect(page.getByRole("dialog",{name:"測定を一時停止しています",exact:true})).toBeVisible();await page.clock.fastForward(100000);
  await expect(page.getByTestId("assessment-time")).toHaveText("60");await page.getByRole("button",{name:"つづける",exact:true}).click();await page.clock.runFor(60000);await expect(page.getByTestId("assessment-ready")).toBeVisible();
  await answer(page);await page.clock.runFor(5000);await page.getByRole("button",{name:"一時停止",exact:true}).click();const remaining=await page.getByTestId("assessment-time").innerText();await page.clock.fastForward(100000);await expect(page.getByTestId("assessment-time")).toHaveText(remaining);
  await page.getByRole("button",{name:"中断して戻る（記録しない）",exact:true}).last().click();expect((await saved(page)).profiles[0].assessments).toEqual([]);
});
test("quota failure leaves bytes and preferred level unchanged; retry saves result once",async({page})=>{
  await setup(page);await start(page);await stableTwo(page);
  const before=await page.evaluate(key=>localStorage.getItem(key),KEY);
  await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==="typing-fishing.save")throw new DOMException("full","QuotaExceededError");original.call(this,key,value);};(window as unknown as {restoreStorage:()=>void}).restoreStorage=()=>{Storage.prototype.setItem=original;};});
  await end(page);await expect(page.getByText("この結果はまだ保存されていません。",{exact:true})).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBe(before);
  await page.evaluate(()=>(window as unknown as {restoreStorage:()=>void}).restoreStorage());await page.getByRole("button",{name:"保存を再試行",exact:true}).click();await expect.poll(async()=>(await saved(page)).profiles[0].assessments.length).toBe(1);expect((await saved(page)).profiles[0].lastLevelId).toBe("JP2");await page.reload();expect((await saved(page)).profiles[0].assessments).toHaveLength(1);
});
test("played level saves on start, survives abort/reload, and stays separate per captain",async({page})=>{
  await setup(page);await page.getByRole("radio",{name:/通常練習/}).check();await page.locator('.level-card').filter({hasText:"Lv.3"}).click();await page.getByRole("button",{name:"釣りをはじめる",exact:true}).click();
  await expect(page.locator(".sea-scene:not(.decorative)")).toBeVisible();
  await expect(page.locator(".sea-scene:not(.decorative)")).toHaveAttribute("data-ready", "true");expect((await saved(page)).profiles[0].lastLevelId).toBe("JP3");
  await page.getByRole("button",{name:"一時停止",exact:true}).click();await page.getByRole("button",{name:"中断して戻る（記録しない）",exact:true}).click();await expect(page.locator('.level-card[aria-pressed="true"]')).toContainText("Lv.3");
  await page.reload();await page.getByRole("button",{name:"釣りにでかける",exact:true}).click();await expect(page.locator('.level-card[aria-pressed="true"]')).toContainText("Lv.3");
  await page.locator('.profile-switch').click();await page.getByRole("button",{name:"船長をつくる",exact:true}).click();await page.getByLabel("ニックネーム").fill("Second");await page.getByRole("button",{name:"この船長ではじめる",exact:true}).click();await page.getByRole("button",{name:"釣りにでかける",exact:true}).click();await expect(page.locator('.level-card[aria-pressed="true"]')).toContainText("Lv.1");
  await page.locator('.profile-switch').click();await page.locator('.profile-select').filter({hasText:"LevelReview"}).click();await page.getByRole("button",{name:"釣りにでかける",exact:true}).click();await expect(page.locator('.level-card[aria-pressed="true"]')).toContainText("Lv.3");
  await page.getByRole("radio",{name:/レベル測定/}).check();await start(page);await expect(page.getByTestId("assessment-level")).toHaveAttribute("data-level-id","JP1");
});
test("failed level-preference save prevents game start and preserves old data",async({page})=>{
  await setup(page);await page.getByRole("radio",{name:/通常練習/}).check();const before=await page.evaluate(key=>localStorage.getItem(key),KEY);
  await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException("full","QuotaExceededError");};});
  await page.getByRole("button",{name:"釣りをはじめる",exact:true}).click();await expect(page.getByRole("alert")).toContainText("保存容量");await expect(page.getByRole("heading",{name:"今日は、どの海へ？",exact:true})).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBe(before);
});

test("selected 30-second English assessment keeps old measurements and uses its own timer",async({page})=>{
  await setup(page,"ja","en");
  await page.getByRole("button",{name:"30秒",exact:true}).click();
  const old={id:"old-v1",endedAt:"2026-12-01T00:00:00.000Z",track:"ja",criteria:{version:1,stageSeconds:20,minimumAccuracy:90,minimumCorrectKeys:10},stages:[{levelId:"JP1",correct:1,incorrect:0,accuracy:100,cpm:3,minimumCpm:30,passed:false}],recommendedLevelId:null};
  await page.evaluate(({key,old})=>{const data=JSON.parse(localStorage.getItem(key)!);data.profiles[0].assessments=[old];localStorage.setItem(key,JSON.stringify(data));},{key:KEY,old});
  await page.reload();await page.getByRole("button",{name:"釣りにでかける",exact:true}).click();await page.getByRole("radio",{name:/レベル測定/}).check();await page.getByLabel("問題の言語",{exact:true}).selectOption("en");await page.getByRole("button",{name:"30秒",exact:true}).click();
  // Freeze wall-clock progress while typing; advance only the requested 30 seconds.
  await start(page);await expect(page.getByTestId("assessment-time")).toHaveText("30");
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await stableTwo(page);await page.clock.fastForward(29000);await page.clock.runFor(100);await expect(page.getByTestId("assessment-time")).toHaveText("1");await page.clock.runFor(1100);
  await expect(page.getByTestId("recommended-level")).toHaveAttribute("data-level-id","EN2");await expect.poll(async()=>(await saved(page)).profiles[0].assessments.length).toBe(2);
  expect((await saved(page)).profiles[0].assessments[0]).toEqual(old);expect((await saved(page)).profiles[0].assessments[1].criteria.durationSeconds).toBe(30);
});

for(const language of ["ja","en"] as const)test(`mistakes retain partial input until completion, then lower once in ${language}`,async({page})=>{
  await setup(page,language);await start(page,language);await answer(page);await answer(page);
  const level=page.getByTestId("assessment-level"), area=page.getByTestId("assessment-input");const prefix=language==="ja"?"JP":"EN";
  await expect(level).toHaveAttribute("data-level-id",prefix+"3");await type(page,1);
  const before={question:await page.getByTestId("assessment-question").innerText(),typed:await area.locator('.typed').innerText(),next:await page.getByTestId("assessment-next-key").innerText(),answered:await page.getByTestId("assessment-answered").innerText()};
  const wrong=before.next==="z"?"q":"z";await page.keyboard.type(wrong+wrong);
  await expect(page.getByTestId("assessment-question")).toHaveText(before.question);await expect(area.locator('.typed')).toHaveText(before.typed);await expect(page.getByTestId("assessment-next-key")).toHaveText(before.next);await expect(page.getByTestId("assessment-answered")).toHaveText(before.answered);await expect(level).toHaveAttribute("data-level-id",prefix+"3");await expect(page.getByTestId("assessment-mistake")).toBeVisible();
  await page.screenshot({path:`test-results/completion-mistake-${language}.png`,fullPage:true});
  await answer(page);await expect(level).toHaveAttribute("data-level-id",prefix+"2");await answer(page);await expect(level).toHaveAttribute("data-level-id",prefix+"3");await end(page);
  await expect(page.getByTestId("recommended-level")).toBeVisible();await expect.poll(async()=>(await saved(page)).profiles[0].assessments.length).toBe(1);
  const r=(await saved(page)).profiles[0].assessments[0];expect(r.responses).toHaveLength(4);expect(r.responses[2]).toEqual({levelId:prefix+"3",outcome:"incorrect"});expect(r.responses[3]).toEqual({levelId:prefix+"2",outcome:"correct"});expect(r.incorrectKeys).toBe(2);expect(r.criteria.version).toBe(4);
});
test("time runs out during a mistaken unfinished question without counting it as an answer",async({page})=>{
  await setup(page,"ja","en");await start(page);await answer(page);await type(page,1);const next=await page.getByTestId("assessment-next-key").innerText();await page.keyboard.type(next==="z"?"q":"z");await end(page);
  await expect(page.getByTestId("recommended-level")).toHaveText("今回は判定できませんでした");await expect.poll(async()=>(await saved(page)).profiles[0].assessments.length).toBe(1);const r=(await saved(page)).profiles[0].assessments[0];expect(r.responses).toHaveLength(1);expect(r.finalLevelId).toBe("EN2");expect(r.incorrectKeys).toBe(1);expect((await saved(page)).profiles[0].lastLevelId).toBeUndefined();
});
