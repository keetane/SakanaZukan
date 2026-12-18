import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { SpotId } from '../../src/types';
const KEY = 'typing-fishing.save';
const data = JSON.parse(readFileSync('src/data/fish.json', 'utf8')) as {id:string;name:string;englishName:string;spotIds:string[];minRank:number;weight:number}[];
const credits = JSON.parse(readFileSync('src/data/assetCredits.json', 'utf8')).artworks as {fishId:string;creator:string}[];
function seedFor(spot:SpotId, fishId:string) {
  // Resolve a deterministic synthetic fixture using the unchanged game's PRNG.
  // One JP1 answer consumes the initial question shuffle, then draws a rank-1 fish.
  const questions = JSON.parse(readFileSync('src/data/questions/questions.json','utf8')) as {levelId:string}[];
  const pool = data.filter(f => f.id !== 'starfish' && f.spotIds.includes(spot) && f.minRank <= 1);
  const total = pool.reduce((sum,f)=>sum+f.weight,0);
  for (let seed = 1; seed < 10000; seed++) {
    let state=seed>>>0;
    const rng=()=>{state=(state+0x6d2b79f5)>>>0;let v=state;v=Math.imul(v^v>>>15,v|1);v^=v+Math.imul(v^v>>>7,v|61);return ((v^v>>>14)>>>0)/4294967296;};
    for(let i=questions.filter(q=>q.levelId==='JP1').length-1;i>0;i--)rng();
    let value=rng()*total;
    for(const f of pool){value-=f.weight;if(value<0){if(f.id===fishId)return seed;break;}}
  }
  throw Error('Catch test seed not found');
}
for (const [spot,fishId] of [['offshore','salmo-salar'],['deep','pandalus-eous']] as const) test(`new ${fishId} catches, persists, shows photo/source/zoom and translates`, async ({ page }) => {
  const seed = seedFor(spot,fishId), creature = data.find(f=>f.id===fishId)!;
  // Seed and unlock only the isolated test browser. Product randomness and progression are unchanged.
  await page.addInitScript(seed=>{const original=crypto.getRandomValues.bind(crypto);Object.defineProperty(crypto,'getRandomValues',{value:(array:Uint32Array)=>array instanceof Uint32Array&&array.length===1?(array[0]=seed,array):original(array)});},seed);
  const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.clock.install();await page.goto('./');await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('SushiReview');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();await expect(page.getByText('こんにちは、SushiReview船長。')).toBeVisible();
  await page.evaluate(key=>{const d=JSON.parse(localStorage.getItem(key)!);d.profiles[0].unlockedSpotIds=['pier','beach','rocks','offshore','deep'];d.profiles[0].settings.renderQuality='light';localStorage.setItem(key,JSON.stringify(d));},KEY);await page.reload();
  await page.getByRole('button',{name:'魚図鑑',exact:true}).click();await expect(page.locator('.collection-total')).toContainText('/ 200 種');await expect(page.locator('.collection-total')).toContainText('達成率 0%');
  await page.getByRole('button',{name:'ホーム',exact:true}).click();await page.getByRole('button',{name:'釣りにでかける',exact:true}).click();await page.locator('.spot-card').filter({hasText:spot==='offshore'?'沖合':'深海'}).click();await page.getByRole('button',{name:'30秒',exact:true}).click();await page.getByRole('button',{name:'釣りをはじめる',exact:true}).click();
  const gate=page.getByRole('button',{name:'キーボードでプレイする',exact:true});if(await gate.isVisible())await gate.click();await expect(page.locator('.immersive-scene')).toHaveAttribute('data-ready','true');await page.clock.runFor(5200);await page.getByTestId('typing-area').focus();await page.keyboard.type(await page.getByTestId('next-key').innerText());await page.clock.fastForward(31000);await page.clock.runFor(1900);
  await expect(page.getByTestId('catch-reveal')).toHaveAttribute('data-fish-id',fishId);await page.screenshot({path:`test-results/expansion-${fishId}-landing.png`});await page.getByRole('button',{name:'釣果を見る',exact:true}).click();await expect(page.getByRole('heading',{name:'今回のきろく',exact:true})).toBeVisible();await expect(page.locator('.catch-card')).toContainText(creature.name);
  await page.reload();await page.getByRole('button',{name:'魚図鑑',exact:true}).click();await expect(page.locator('.collection-total')).toContainText('達成率 0.5%');await expect(page.locator('.fish-card.known')).toHaveCount(1);await expect(page.locator('.fish-card.unknown')).toHaveCount(213);await expect(page.locator('.fish-card.unknown:disabled')).toHaveCount(213);
  await page.getByRole('button',{name:`${creature.name}の詳細`,exact:true}).click();const detail=page.locator('.fish-detail-modal');await expect(detail.getByRole('img',{name:creature.name,exact:true})).toBeVisible();await detail.getByRole('button',{name:'出典',exact:true}).click();await expect(page.locator('.artwork-source-modal')).toContainText("SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex");await page.keyboard.press('Escape');await detail.getByRole('button',{name:'画像を拡大',exact:true}).click();await expect(page.locator('.artwork-zoom-modal').getByRole('img')).toHaveCount(2);await page.screenshot({path:`test-results/expansion-${fishId}-zoom.png`});await page.keyboard.press('Escape');await page.keyboard.press('Escape');
  await page.getByTestId('language-switch').first().selectOption('en');await page.getByRole('button',{name:`Details for ${creature.englishName}`,exact:true}).click();await expect(page.locator('.fish-detail-modal')).toContainText(creature.englishName);await page.screenshot({path:`test-results/expansion-${fishId}-detail-en.png`});
  const sessions=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].sessions,KEY);expect(sessions).toHaveLength(1);expect(sessions[0].catch.fishId).toBe(fishId);expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBe(true);
});

for(const width of [1365,390])test(`large whale records and mammal category remain readable at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('./');await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('WhaleReview');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();await expect(page.getByText('こんにちは、WhaleReview船長。')).toBeVisible();
 // A synthetic historic large catch; never touches a user's saved profile.
 await page.evaluate(key=>{const d=JSON.parse(localStorage.getItem(key)!);d.profiles[0].sessions=[{id:'large-whale',endedAt:'2026-12-06T00:00:00.000Z',localDate:'2026-12-06',spotId:'offshore',levelId:'JP1',durationSeconds:30,mode:'normal',accuracy:100,cpm:200,normalizedScore:200,correct:100,incorrect:0,maxCombo:100,points:100,catchRank:5,catch:{fishId:'balaenoptera-musculus',lengthCm:2900,weightKg:160000},keyStats:{a:{correct:100,incorrect:0}}}];localStorage.setItem(key,JSON.stringify(d));},KEY);await page.reload();
 await page.getByRole('button',{name:'魚図鑑',exact:true}).click();await page.getByRole('button',{name:'シロナガスクジラの詳細',exact:true}).click();const detail=page.locator('.fish-detail-modal');await expect(detail).toContainText('哺乳類');await expect(detail.getByRole('img',{name:'シロナガスクジラ',exact:true})).toBeVisible();expect(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);await page.screenshot({path:`test-results/expansion-whale-${width}.png`});await page.keyboard.press('Escape');
 await page.getByTestId('language-switch').first().selectOption('en');await page.getByRole('button',{name:'Details for Blue whale',exact:true}).click();await expect(detail).toContainText('Mammals');expect(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);await page.screenshot({path:`test-results/expansion-whale-en-${width}.png`});
});
