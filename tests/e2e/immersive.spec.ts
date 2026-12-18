import {test,expect,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
const {artworks}=JSON.parse(readFileSync('src/data/assetCredits.json','utf8')) as {artworks:{fishId:string;viewport:number[]}[]};
const KEY='typing-fishing.save';
async function setup(page:Page,quality='standard',spot='rocks'){
 await page.goto('./');await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('SceneReview');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();await expect(page.getByText('こんにちは、SceneReview船長。')).toBeVisible();
 await page.evaluate(({key,quality})=>{const d=JSON.parse(localStorage.getItem(key)!);d.profiles[0].unlockedSpotIds=['pier','beach','rocks','offshore','deep'];d.profiles[0].settings.renderQuality=quality;localStorage.setItem(key,JSON.stringify(d));},{key:KEY,quality});await page.reload();await page.getByRole('button',{name:'釣りにでかける',exact:true}).click();
 const names:Record<string,string>={pier:'防波堤',beach:'砂浜',rocks:'磯',offshore:'沖合',deep:'深海'};await page.locator('.spot-card').filter({hasText:names[spot]}).click();await page.getByRole('button',{name:'30秒',exact:true}).click();
}
async function start(page:Page){await page.getByRole('button',{name:'釣りをはじめる',exact:true}).click();const keyboard=page.getByRole('button',{name:'キーボードでプレイする',exact:true});if(await keyboard.isVisible())await keyboard.click();await expect(page.locator('.immersive-scene')).toHaveAttribute('data-ready','true');}
async function type(page:Page,n:number){for(let i=0;i<n;i++){const key=await page.getByTestId('next-key').innerText();await page.keyboard.type(key==='␣'?' ':key);}}
for(const spot of ['rocks','pier','beach','offshore','deep'])test(`Canvas 2D ${spot} scene, typing and resource disposal`,async({page})=>{
 const errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));await page.clock.install();await setup(page,'light',spot);await start(page);await expect(page.locator('.immersive-scene')).toHaveAttribute('data-renderer','2d');
 const bg:Record<string,string>={pier:'stage_tropical_default',beach:'stage_beach',rocks:'stage_rocky_shore',offshore:'stage_offshore',deep:'stage_deep_sea'};await expect(page.getByTestId('pixel-scene')).toHaveAttribute('data-background',`backgrounds/${bg[spot]}.png`);await page.clock.runFor(5200);await page.getByTestId('typing-area').focus();await type(page,20);await expect(page.locator('.live-stats')).toContainText('30 巻き取りポイント');await page.screenshot({path:`test-results/pixel-stage-${spot}-typing.png`,fullPage:true});
 await page.getByRole('button',{name:'一時停止',exact:true}).click();const remaining=await page.getByTestId('remaining-time').innerText();await page.clock.fastForward(60000);await expect(page.getByTestId('remaining-time')).toHaveText(remaining);
 await page.getByRole('button',{name:'中断して戻る（記録しない）',exact:true}).click();await expect(page.locator('.webgl-mount canvas')).toHaveCount(0);expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].sessions.length,KEY)).toBe(0);
 expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBe(true);
});
test('context loss pauses time, discloses 2D fallback, and resumes the same run',async({page})=>{
 await page.clock.install();await setup(page);await page.route('**/stage_rocky_shore.png',route=>route.abort());await start(page);await expect(page.locator('.immersive-scene')).toHaveAttribute('data-renderer','3d');await page.getByRole('button',{name:'つづける',exact:true}).click();await page.clock.runFor(5200);await page.getByTestId('typing-area').focus();await type(page,3);
 await page.locator('.webgl-mount canvas').evaluate(el=>{const gl=(el as HTMLCanvasElement).getContext('webgl2')!;const ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('Context loss test unsupported');ext.loseContext();});
 await expect(page.getByRole('dialog',{name:'ひと休みしよう',exact:true})).toBeVisible();await expect(page.locator('.immersive-scene')).toHaveAttribute('data-renderer','fallback');const remaining=await page.getByTestId('remaining-time').innerText();await page.clock.fastForward(60000);await expect(page.getByTestId('remaining-time')).toHaveText(remaining);
 await page.getByRole('button',{name:'つづける',exact:true}).click();await expect(page.getByTestId('typing-area')).toBeFocused();await type(page,2);await page.clock.fastForward(31000);await page.clock.runFor(4000);await expect(page.getByRole('heading',{name:'今回のきろく',exact:true})).toBeVisible();
 const sessions=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].sessions,KEY);expect(sessions).toHaveLength(1);expect(sessions[0].correct).toBe(5);
});
test('pixel scene uses no photographic environment assets',async({page})=>{
 const environment:string[]=[];page.on('request',r=>{if(r.url().includes('/assets/environment/'))environment.push(r.url());});await setup(page);await start(page);await expect(page.locator('.immersive-scene')).toHaveAttribute('data-renderer','2d');expect(environment).toEqual([]);
});
test('render quality preferences persist, and reduced-motion quality changes do not trap resume',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.clock.install();await setup(page,'light');await page.getByRole('button',{name:'設定',exact:true}).click();await page.getByLabel('描画品質',{exact:true}).selectOption('high');await page.getByLabel('カメラの揺れと水しぶきを減らす').check();await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].settings.reducedMotion,KEY)).toBe(true);await page.reload();await page.getByRole('button',{name:'設定',exact:true}).click();await expect(page.getByLabel('描画品質',{exact:true})).toHaveValue('high');await expect(page.getByLabel('カメラの揺れと水しぶきを減らす')).toBeChecked();await page.getByRole('button',{name:'ホーム',exact:true}).click();await page.getByRole('button',{name:'釣りにでかける',exact:true}).click();await start(page);await page.clock.runFor(5200);await page.getByRole('button',{name:'一時停止',exact:true}).click();await page.getByRole('dialog').getByLabel('カメラの揺れと水しぶきを減らす').uncheck();await expect(page.getByRole('button',{name:'つづける',exact:true})).toBeEnabled();await page.getByRole('button',{name:'つづける',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByTestId('typing-area')).toBeFocused();await type(page,1);
});

test('leaving during scene loading cannot start an unseen timed game',async({page})=>{
 await page.clock.install();await setup(page);let release:()=>void=()=>{};const gate=new Promise<void>(resolve=>{release=resolve;});await page.route('**/PixelScene-*.js',async route=>{await gate;await route.continue();});
 await page.getByRole('button',{name:'釣りをはじめる',exact:true}).click();await expect(page.locator('.immersive-scene')).toHaveAttribute('data-ready','false');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await expect(page.getByRole('dialog',{name:'ひと休みしよう',exact:true})).toBeVisible();release();await expect(page.locator('.immersive-scene')).toHaveAttribute('data-ready','true');await page.clock.fastForward(120000);await expect(page.getByTestId('remaining-time')).toHaveText('30');
 await page.getByRole('button',{name:'つづける',exact:true}).click();await page.clock.runFor(5200);await expect(page.getByTestId('typing-area')).toBeFocused();await type(page,1);await page.getByRole('button',{name:'一時停止',exact:true}).click();await page.getByRole('button',{name:'中断して戻る（記録しない）',exact:true}).click();expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].sessions.length,KEY)).toBe(0);
});

test('completed landing exposes the catch, hides input HUD, and skip saves once',async({page})=>{
 await page.clock.install();await setup(page);await start(page);await page.clock.runFor(5200);await page.getByTestId('typing-area').focus();await type(page,1);await page.clock.fastForward(31000);await page.clock.runFor(100);await expect(page.getByTestId('catch-reveal')).toBeVisible();await expect(page.getByTestId('typing-area')).toBeHidden();await expect(page.locator('.immersive-keyboard')).toBeHidden();const fishId=await page.getByTestId('catch-reveal').getAttribute('data-fish-id');await page.getByRole('button',{name:'釣果を見る',exact:true}).click();await expect(page.getByRole('heading',{name:'今回のきろく',exact:true})).toBeVisible();await expect(page.getByText('このブラウザに保存しました',{exact:true})).toBeVisible();await page.clock.fastForward(10000);const sessions=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].sessions,KEY);expect(sessions).toHaveLength(1);expect(sessions[0].catch.fishId).toBe(fishId);
});

test('normal practice waits for the first letter, ignores non-text input and scores the starting key',async({page})=>{
 await page.clock.install();await setup(page,'light');await start(page);await page.clock.runFor(2300);
 await expect(page.locator('.immersive-scene')).toHaveClass(/phase-ready/);await expect(page.getByTestId('typing-area')).toBeFocused();await expect(page.getByTestId('countdown')).toHaveCount(0);
 await page.keyboard.press('Shift');await page.keyboard.press('Control+a');await page.getByTestId('typing-area').dispatchEvent('keydown',{key:'a',isComposing:true});await page.getByTestId('typing-area').dispatchEvent('keydown',{key:'a',repeat:true});
 await page.clock.runFor(61000);await expect(page.getByTestId('remaining-time')).toHaveText('30');await expect(page.locator('.immersive-scene')).toHaveClass(/phase-ready/);await expect(page.locator('.live-stats')).toContainText('正解 0');
 const expected=await page.getByTestId('next-key').innerText();await page.keyboard.type(expected==='z'?'x':'z');await expect(page.locator('.live-stats')).toContainText('誤入力 1');await expect(page.getByTestId('next-key')).toHaveText(expected);
 await expect(page.getByTestId('remaining-time')).toHaveText('30');await page.clock.runFor(1000);await expect(page.getByTestId('remaining-time')).toHaveText('29');await type(page,1);await expect(page.locator('.live-stats')).toContainText('正解 1');
});

for(const width of [1365,390])for(const sample of [{shape:'portrait',seed:8,fishId:'goniistius-zebra'},{shape:'landscape',seed:5,fishId:'lateolabrax-latus'}])test(`landing fits ${sample.shape} pixel art with safe padding at ${width}px and holds two extra seconds`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 // Seed only this synthetic browser's game stream; product RNG and unlocks are unchanged.
 await page.addInitScript(seed=>{const original=crypto.getRandomValues.bind(crypto);Object.defineProperty(crypto,'getRandomValues',{value:(array:Uint32Array)=>array instanceof Uint32Array&&array.length===1?(array[0]=seed,array):original(array)});},sample.seed);
 await page.clock.install();await setup(page,'light');await start(page);await page.clock.runFor(2300);await type(page,1);await page.clock.fastForward(31000);await page.clock.runFor(1900);
 const reveal=page.getByTestId('catch-reveal');await expect(reveal).toBeVisible();await expect(reveal).toHaveAttribute('data-fish-id',sample.fishId);
 const svg=reveal.getByTestId('pixel-fish-artwork'),art=artworks.find(a=>a.fishId===sample.fishId)!;
 // Read both boxes in the same animation frame, avoiding scale changes between calls.
 const {image,frame}=await svg.evaluate(el=>{const i=el.getBoundingClientRect(),f=el.parentElement!.getBoundingClientRect();return {image:{width:i.width,height:i.height,x:i.x},frame:{width:f.width,height:f.height}};});
 await expect(svg).toHaveAttribute('preserveAspectRatio','xMidYMid meet');expect(image.height).toBeLessThanOrEqual(360);
 expect(frame.width-image.width).toBeLessThanOrEqual(8.1);expect(frame.height-image.height).toBeLessThanOrEqual(8.1);
 expect(image.width).toBeGreaterThan(100);expect(image.x).toBeGreaterThanOrEqual(0);expect(image.x+image.width).toBeLessThanOrEqual(width);
 await page.screenshot({path:`test-results/landing-${sample.shape}-${width}.png`,fullPage:true});
 await page.clock.runFor(1500);await expect(reveal).toBeVisible();await expect(page.getByRole('heading',{name:'今回のきろく',exact:true})).toHaveCount(0);
 await page.clock.runFor(600);await expect(page.getByRole('heading',{name:'今回のきろく',exact:true})).toBeVisible();
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).profiles[0].sessions.length,KEY)).toBe(1);
});
