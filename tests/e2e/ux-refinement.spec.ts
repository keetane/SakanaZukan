import {test,expect,type Page} from "@playwright/test";
import {readFileSync} from "node:fs";
import type {Question} from "../../src/types";
const questions=JSON.parse(readFileSync("src/data/questions/questions.json","utf8")) as Question[];
const KEY="typing-fishing.save";
const meaningsById=JSON.parse(readFileSync("src/data/questions/meanings.ja.json","utf8")) as Record<string,string>;
async function profile(page:Page,highest="pier",english=false){
  await page.goto("./");
  if(english)await page.getByTestId("language-switch").first().selectOption("en");
  await page.getByRole("button",{name:english?"Create a captain":"船長をつくる",exact:true}).click();
  await page.getByLabel(english?"Nickname":"ニックネーム").fill("UXReview");
  await page.getByRole("button",{name:english?"Start with this captain":"この船長ではじめる",exact:true}).click();
  await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)??"{}").profiles?.length,KEY)).toBe(1);
  await page.evaluate(({k,highest})=>{const d=JSON.parse(localStorage.getItem(k)!);d.profiles[0].unlockedSpotIds=[highest,"pier"].filter((id,i,a)=>a.indexOf(id)===i);d.profiles[0].settings.renderQuality="light";localStorage.setItem(k,JSON.stringify(d));},{k:KEY,highest});
  await page.reload();await page.getByRole("button",{name:english?"Go fishing":"釣りにでかける",exact:true}).click();
}
async function keyboardNotice(page:Page){
  const button=page.getByRole("button",{name:/^(キーボードでプレイする|Play with a keyboard)$/});
  if(await button.isVisible())await button.click();
}
for(const highest of ["pier","beach","rocks","diving","offshore","deep"])test(`assessment uses highest unlocked ${highest}, keeps first-input timing, disposes without a catch`,async({page})=>{
  const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));await page.clock.install();await profile(page,highest);
  await page.getByRole("radio",{name:/レベル測定/}).check();await page.getByLabel("問題の言語",{exact:true}).selectOption("en");await page.getByRole("button",{name:"30秒",exact:true}).click();await page.getByRole("button",{name:"レベル測定をはじめる",exact:true}).click();
  await expect(page.getByTestId("assessment-background")).toHaveAttribute("data-spot-id",highest);
  await expect(page.locator(".immersive-scene")).toHaveAttribute("data-renderer","3d");await expect(page.getByTestId("assessment-input")).toBeFocused();
  const text=await page.getByTestId("assessment-question").innerText(),q=questions.find(q=>q.levelId==="EN1"&&q.display===text)!;
  await expect(page.getByTestId("question-meaning")).toContainText(meaningsById[q.id]);await expect(page.getByTestId("question-meaning")).toHaveAttribute("lang","ja");
  await page.clock.fastForward(60000);await page.clock.runFor(100);await expect(page.getByTestId("assessment-time")).toHaveText("30");
  await page.screenshot({path:`test-results/ux-assessment-${highest}.png`,fullPage:true});
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await page.keyboard.type(await page.getByTestId("assessment-next-key").innerText());await page.clock.runFor(1100);await expect(page.getByTestId("assessment-time")).toHaveText("29");
  if(highest==="deep"){
    await page.locator(".webgl-mount canvas").evaluate(el=>{const ext=(el as HTMLCanvasElement).getContext("webgl2")!.getExtension("WEBGL_lose_context");if(!ext)throw Error("No context-loss support");ext.loseContext();});
    await expect(page.getByRole("dialog",{name:"測定を一時停止しています",exact:true})).toBeVisible();await page.clock.fastForward(60000);await expect(page.getByTestId("assessment-time")).toHaveText("29");await page.getByRole("button",{name:"つづける",exact:true}).click();await expect(page.getByTestId("assessment-input")).toBeFocused();
  }
  await page.getByRole("button",{name:"中断して戻る（記録しない）",exact:true}).click();await expect(page.locator(".webgl-mount canvas")).toHaveCount(0);const p=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).profiles[0],KEY);expect(p.sessions).toEqual([]);expect(p.assessments??[]).toEqual([]);expect(errors).toEqual([]);
});
for(const {width,english} of [{width:1365,english:false},{width:390,english:true}])test(`start above duration, Japanese meaning and human diving arm at ${width}px`,async({page})=>{
  const requests:string[]=[],errors:string[]=[];page.on("request",r=>requests.push(r.url()));page.on("pageerror",e=>errors.push(e.message));await page.setViewportSize({width,height:1000});await page.emulateMedia({reducedMotion:"reduce"});await page.clock.install();await profile(page,"diving",english);
  await page.locator(".spot-card").filter({hasText:english?"Freediving":"素潜り"}).click();await page.locator(".level-card").nth(13).click();await page.getByRole("button",{name:english?"30s":"30秒",exact:true}).click();
  const start=page.getByRole("button",{name:english?"Start freediving":"素潜りをはじめる",exact:true});const action=await start.boundingBox(),duration=await page.getByRole("heading",{name:english?"Practice duration":"練習時間",exact:true}).boundingBox();expect(action!.y+action!.height).toBeLessThan(duration!.y);
  await page.screenshot({path:`test-results/ux-setup-${width}.png`,fullPage:true});await start.click();await keyboardNotice(page);await expect(page.locator(".immersive-scene")).toHaveAttribute("data-renderer","3d");await page.clock.runFor(2300);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await page.getByTestId("typing-area").focus();
  const text=await page.getByTestId("question").innerText(),q=questions.find(q=>q.levelId==="EN6"&&q.display===text)!;await expect(page.getByTestId("question-meaning")).toContainText(meaningsById[q.id]);
  const input=await page.getByTestId("typing-area").boundingBox(),keyboard=await page.locator(".immersive-keyboard").boundingBox();expect(input!.y+input!.height).toBeLessThanOrEqual(keyboard!.y);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/ux-diving-arm-${width}.png`,fullPage:true});
  const answer=((await page.getByTestId("next-key").innerText())+(await page.getByTestId("remaining-keys").innerText())).replaceAll("␣"," ");await page.keyboard.type(answer);await expect(page.getByTestId("question")).not.toHaveText(text);await expect(page.locator(".live-stats")).toContainText(`${english?"Correct":"正解"} ${answer.length}`);
  await page.clock.fastForward(31000);await page.clock.runFor(4000);await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).profiles[0].sessions.length,KEY)).toBe(1);expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==="http://127.0.0.1:4173")).toBe(true);
});
for(const width of [1365,390])test(`landed photo is 1.5 times larger with a viewport cap at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1000});await page.emulateMedia({reducedMotion:"reduce"});
  await page.addInitScript(()=>{const original=crypto.getRandomValues.bind(crypto);Object.defineProperty(crypto,"getRandomValues",{value:(array:Uint32Array)=>array instanceof Uint32Array&&array.length===1?(array[0]=5,array):original(array)});});
  await page.clock.install();await profile(page,"rocks");await page.locator(".spot-card").filter({hasText:"磯"}).click();await page.getByRole("button",{name:"30秒",exact:true}).click();await page.getByRole("button",{name:"釣りをはじめる",exact:true}).click();await keyboardNotice(page);await expect(page.locator(".immersive-scene")).toHaveAttribute("data-renderer","3d");await page.clock.runFor(2300);await page.getByTestId("typing-area").focus();await page.keyboard.type(await page.getByTestId("next-key").innerText());await page.clock.fastForward(31000);await page.clock.runFor(1900);
  const reveal=page.getByTestId("catch-reveal");await expect(reveal).toHaveAttribute("data-fish-id","lateolabrax-latus");const box=await reveal.getByTestId("historical-artwork").boundingBox();expect(box!.width).toBeCloseTo(Math.min(480,width-56),0);expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width);await page.screenshot({path:`test-results/ux-landing-${width}.png`,fullPage:true});
  await page.getByRole("button",{name:"釣果を見る",exact:true}).click();await page.clock.runFor(100);await expect(page.getByRole("heading",{name:"今回のきろく",exact:true})).toBeVisible();const result=page.locator(".catch-card .fish-art .historical-artwork");const dimensions=await result.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,maxWidth:getComputedStyle(el).maxWidth}));expect(dimensions.maxWidth).toBe("570px");expect(dimensions.height).toBe(width<600?270:285);if(width===1365)expect(dimensions.width).toBe(570);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/ux-result-${width}.png`,fullPage:true});
});
