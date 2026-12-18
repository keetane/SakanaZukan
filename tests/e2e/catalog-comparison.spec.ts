import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const fish=JSON.parse(readFileSync('src/data/fish.json','utf8')) as {id:string;name:string;englishName:string;rarity:number}[];
const credits=JSON.parse(readFileSync('src/data/assetCredits.json','utf8')).artworks as {fishId:string;localPath:string;mediaType:string}[];
for(const width of [1365,390])for(const language of ['ja','en'] as const)test(`catalog names, rarity and direct two-image comparison at ${width}px in ${language}`,async({page})=>{
 const ja=language==='ja',errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));await page.setViewportSize({width,height:1000});
 await page.goto('./');await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('CatalogReview');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();if(!ja)await page.getByTestId('language-switch').first().selectOption('en');
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('typing-fishing.save')??'{}').language)).toBe(language);
 await page.getByRole('button',{name:ja?'魚図鑑':'Collection',exact:true}).click();await expect(page.locator('.collection-view-control,.collection-art-credits,main > .notice')).toHaveCount(0);await expect(page.locator('.fish-card')).toHaveCount(0);await page.getByRole('combobox',{name:ja?'捕獲状況':'Discovery status',exact:true}).selectOption('unknown');
 const before=await page.evaluate(()=>localStorage.getItem('typing-fishing.save')),preview=page.locator('.fish-grid');
 const actual=await preview.locator('.fish-card strong').allTextContents();
 expect(actual).toEqual(fish.map(f=>ja?f.name:f.englishName));await expect(preview.locator('.fish-card:disabled')).toHaveCount(0);await expect(preview.locator('details,.artwork-credit')).toHaveCount(0);
 await page.screenshot({path:`test-results/catalog-names-${language}-${width}.png`});
 for(const id of ['starfish','suggrundus-meerdervoortii','trichiurus-japonicus']){
  const f=fish.find(f=>f.id===id)!,photo=credits.find(a=>a.fishId===id)!,name=ja?f.name:f.englishName;
  const card=preview.getByRole('button',{name:ja?`${name}の詳細`:`Details for ${name}`,exact:true});await card.click();
  const zoom=page.locator('.fish-detail-modal'),pixel=zoom.getByTestId('pixel-fish-artwork'),reference=zoom.getByTestId('historical-artwork');await expect(pixel).toHaveAttribute('data-fish-id',id);await expect(reference).toBeVisible();await expect(reference.locator('image')).toHaveAttribute('href','./'+photo.localPath);await reference.locator('image').evaluate(async el=>{const img=new Image();img.src=el.getAttribute('href')!;await img.decode();});
  const panels=await zoom.locator('.comparison-image').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};}));for(const p of panels){expect(p.width).toBeGreaterThan(100);expect(p.height).toBeGreaterThan(100);}{expect(panels[1].x).toBeGreaterThan(panels[0].x+panels[0].width);expect(Math.abs(panels[0].y-panels[1].y)).toBeLessThan(1);}
  const isPhoto=photo.mediaType==='photo',kind=ja?(isPhoto?'写真':'資料図版'):(isPhoto?'Photograph':'Reference illustration');await expect(zoom.getByRole('heading',{name:kind,exact:true})).toBeVisible();
  if(!isPhoto)await expect(zoom).toContainText(ja?'写真は未収録':'A photograph of this species is not available');
  const source=zoom.getByRole('button',{name:ja?`${kind}の出典`:`Source for ${kind}`,exact:true});await source.click();await expect(page.locator('.artwork-source-modal .artwork-credit')).toBeVisible();await expect(page.locator('.artwork-source-modal')).not.toContainText('SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex');await page.keyboard.press('Escape');await expect(source).toBeFocused();
  const pixelKind=ja?'ドット絵':'Pixel art';await zoom.getByRole('button',{name:ja?`${pixelKind}の出典`:`Source for ${pixelKind}`,exact:true}).click();await expect(page.locator('.artwork-source-modal')).toContainText('UNLICENSED');await page.keyboard.press('Escape');
  if(id==='starfish'){
   await page.screenshot({path:`test-results/catalog-comparison-${language}-${width}.png`});await expect(zoom.getByLabel(ja?'表示倍率':'Zoom',{exact:true})).toHaveCount(0);
  }
  await page.keyboard.press('Escape');await expect(zoom).toHaveCount(0);await expect(card).toBeFocused();
 }
 expect(await page.evaluate(()=>localStorage.getItem('typing-fishing.save'))).toBe(before);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBe(true);
});
