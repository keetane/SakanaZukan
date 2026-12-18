import {test,expect} from '@playwright/test';
import {readFileSync,mkdirSync} from 'node:fs';
const key='typing-fishing.save',output='test-results/season-shark-test';
const fish=JSON.parse(readFileSync('src/data/fish.json','utf8')) as {id:string;name:string;englishName:string}[];
const frames=JSON.parse(readFileSync('src/data/encyclopediaPixelFrames.json','utf8')) as {fishId:string;displayViewport?:number[];contentVersion?:string;localPath:string}[];
const config=JSON.parse(readFileSync('src/data/pixel2d.json','utf8'));
const targets=[111,112,113,114,115,116,118,119,120,121,122,201,214];
for(const width of [1365,390])for(const language of ['ja','en'] as const)test(`seasons, current spot previews and face-forward sharks ${width} ${language}`,async({page})=>{
 const ja=language==='ja',errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));mkdirSync(output,{recursive:true});await page.setViewportSize({width,height:1100});await page.goto('./');
 await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('SeasonReview');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)??'{}').profiles?.length,key)).toBe(1);
 if(!ja)await page.getByTestId('language-switch').first().selectOption(language);
 await page.getByRole('button',{name:ja?'釣りにでかける':'Go fishing',exact:true}).click();const cards=page.locator('.spot-card');await expect(cards).toHaveCount(6);await expect(cards.nth(0)).toBeEnabled();await expect(cards.nth(5)).toBeDisabled();
 const ids=['pier','beach','rocks','diving','offshore','deep'];
 for(const [i,id] of ids.entries()){
  const image=cards.nth(i).locator('.spot-pixel-preview');await expect(image).toHaveJSProperty('src',`http://127.0.0.1:4173/ocean/assets/pixel2d/${config.stages[id].preview}?v=${config.stages[id].previewVersion}`);await expect(image).toHaveJSProperty('naturalWidth',1672);await expect(image).toHaveJSProperty('naturalHeight',941);await expect(cards.nth(i).locator('svg').filter({has:page.locator('image')})).toHaveCount(0);
 }
 await page.screenshot({path:`${output}/spot-cards-locked-${language}-${width}.png`,fullPage:true});
 await page.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k)!);s.profiles[0].unlockedSpotIds=['pier','beach','rocks','diving','offshore','deep'];localStorage.setItem(k,JSON.stringify(s));},key);await page.reload();await page.getByRole('button',{name:ja?'釣りにでかける':'Go fishing',exact:true}).click();await expect(cards.nth(5)).toBeEnabled();await cards.nth(5).click();await expect(cards.nth(5)).toHaveAttribute('aria-pressed','true');await page.screenshot({path:`${output}/spot-cards-${language}-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:ja?'魚図鑑':'Collection',exact:true}).click();await page.getByRole('combobox',{name:ja?'捕獲状況':'Discovery status',exact:true}).selectOption('unknown');const before=await page.evaluate(k=>localStorage.getItem(k),key);
 for(const no of [...targets,2,17,96,143]){
  const f=fish[no-1];await page.getByRole('button',{name:ja?`${f.name}の詳細`:`Details for ${f.englishName}`,exact:true}).click();const modal=page.locator('.fish-detail-modal'),season=modal.getByTestId('species-season');await expect(season.getByRole('heading',{name:ja?'釣れる時期':'Fishing season',exact:true})).toBeVisible();
  if(targets.includes(no)){const frame=frames[no-1];await expect(modal.getByTestId('pixel-fish-artwork')).toHaveAttribute('viewBox',frame.displayViewport!.join(' '));await expect(modal.getByTestId('pixel-fish-artwork').locator('image')).toHaveAttribute('href',`./${frame.localPath}?v=${frame.contentVersion}`);await expect(modal.locator('.comparison-image')).toHaveCount(2);await expect(modal.getByRole('button',{name:ja?'画像を拡大':'Enlarge image',exact:true})).toHaveCount(0);if(ja&&width===1365)await modal.locator('.comparison-image').first().screenshot({path:`${output}/in-app-${no}.png`});}
  if(no===201||no===214)await expect(season).toHaveAttribute('data-kind','extinct');
  if(no===17){await expect(season).toHaveAttribute('data-kind','unconfirmed');await expect(season).not.toContainText('4〜11');}
  if(no===2||no===96||no===143){await expect(season).toHaveAttribute('data-kind','angling');if(no===143)await expect(season).toContainText(ja?'アラスカ':'Alaska');await season.scrollIntoViewIfNeeded();await page.screenshot({path:`${output}/season-${no}-${language}-${width}.png`});await modal.getByRole('button',{name:ja?'生態情報の出典':'Ecology sources',exact:true}).click();const sources=page.locator('.species-source-modal');await expect(sources.getByRole('link').filter({hasText:no===143?'Alaska':'Honda'})).toHaveCount(1);await page.keyboard.press('Escape');}
  expect(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);await page.keyboard.press('Escape');
 }
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(before);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBe(true);
});
