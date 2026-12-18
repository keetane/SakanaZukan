import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const frames=JSON.parse(readFileSync('src/data/encyclopediaPixelFrames.json','utf8')) as {fishId:string;contentBounds?:number[];displayViewport?:number[]}[];
const fish=JSON.parse(readFileSync('src/data/fish.json','utf8')) as {id:string;name:string;englishName:string;rarity:number}[];
for(const width of [1365,390])for(const language of ['ja','en'] as const)test(`direct species comparison and search at ${width}px in ${language}`,async({page})=>{
 const ja=language==='ja',errors:string[]=[],requests:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));await page.setViewportSize({width,height:1000});
 await page.goto('./');await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('NewEncyclopedia');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();if(!ja)await page.getByTestId('language-switch').first().selectOption('en');
 await page.getByRole('button',{name:ja?'魚図鑑':'Collection',exact:true}).click();await expect(page.locator('.fish-card')).toHaveCount(fish.length);await expect(page.getByTestId('pixel-fish-artwork')).toHaveCount(0);await expect(page.getByTestId('locked-fish-image')).toHaveCount(fish.length);
 await page.getByRole('combobox',{name:ja?'捕獲状況':'Discovery status',exact:true}).selectOption('unknown');await expect(page.locator('.fish-card')).toHaveCount(fish.length);
 const before=await page.evaluate(()=>localStorage.getItem('typing-fishing.save')),query=page.getByRole('searchbox',{name:ja?'生き物を検索':'Search creatures'}),rarity=page.getByRole('combobox',{name:ja?'レアリティ':'Rarity',exact:true});
 await query.fill('ﾏﾝﾎﾞｳ');await expect(page.locator('.fish-card')).toHaveCount(1);await query.fill('ＭＯＬＡ');await expect(page.locator('.fish-card')).toHaveCount(1);await query.fill('<script>');await expect(page.locator('.fish-card')).toHaveCount(0);await query.fill('');
 await rarity.selectOption('6');await expect(page.locator('.fish-card')).toHaveCount(fish.filter(f=>f.rarity===6).length);await expect(page.locator('.fish-card .rarity-six')).toHaveCount(fish.filter(f=>f.rarity===6).length);for(const badge of await page.locator('.fish-card .rarity-six').all()){await expect(badge).toHaveText('★★★★★★');expect(await badge.evaluate(el=>getComputedStyle(el).color)).toBe('rgb(200, 45, 59)');}await rarity.selectOption('all');
 for(const f of [...fish.slice(200),fish[1],fish[102],fish[154],fish[160],...fish.slice(110,116),...fish.slice(117,122)]){
  const name=ja?f.name:f.englishName;await query.fill(f.id==='magallana-gigas'?'かき':f.id==='mytilus-galloprovincialis'?'むーるがい':f.id==='trachurus-japonicus'?'Trachurus japonicus':name);
  const card=page.getByRole('button',{name:ja?`${name}の詳細`:`Details for ${name}`,exact:true});await card.click();const detail=page.locator('.fish-detail-modal');
  await expect(detail.locator('.comparison-image')).toHaveCount(2);await expect(detail.getByTestId('pixel-fish-artwork')).toHaveAttribute('data-fish-id',f.id);await expect(detail.getByTestId('historical-artwork')).toBeVisible();await expect(detail.getByRole('button',{name:ja?'画像を拡大':'Enlarge image',exact:true})).toHaveCount(0);
  const panels=await detail.locator('.comparison-image').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height};}));expect(panels[1].x).toBeGreaterThan(panels[0].x+panels[0].w);expect(panels[1].y).toBeCloseTo(panels[0].y,0);expect(panels[0].h).toBeGreaterThan(150);
  await expect(detail.getByTestId('species-facts')).toHaveAttribute('data-fish-id',f.id);await expect(detail).toContainText(ja?'生息地':'Habitat');await expect(detail).toContainText(ja?'豆知識':'Facts & observation tips');
  await detail.locator('svg image').evaluateAll(async els=>{for(const el of els){const im=new Image();im.src=el.getAttribute('href')!;await im.decode();}});
  if(f.id==='hapalochlaena-lunulata'){await expect(detail.locator('.rarity')).toHaveText('☠☠☠☠☠');await expect(detail.locator('.creature-danger')).toBeVisible();}
  const tight=frames.find(frame=>frame.fishId===f.id);
  if(tight?.displayViewport){
   const pixel=detail.getByTestId('pixel-fish-artwork');await expect(pixel).toHaveAttribute('viewBox',tight.displayViewport.join(' '));
   const geometry=await pixel.evaluate((node,bounds)=>{
    const svg=node as SVGSVGElement,matrix=svg.getScreenCTM()!,box=svg.getBoundingClientRect();
    const [x,y,w,h]=bounds!,a=new DOMPoint(x,y).matrixTransform(matrix),b=new DOMPoint(x+w,y+h).matrixTransform(matrix);
    return{inside:a.x>=box.left-1&&a.y>=box.top-1&&b.x<=box.right+1&&b.y<=box.bottom+1,fill:Math.max((b.x-a.x)/box.width,(b.y-a.y)/box.height)};
   },tight.contentBounds);
   expect(geometry.inside).toBe(true);expect(geometry.fill).toBeGreaterThan(.96);
   if(['carcharodon-carcharias','rhincodon-typus','helicoprion-sp'].includes(f.id))await page.screenshot({path:`test-results/shark-angle-${f.id}-${language}-${width}.png`});
  }
  if(f.id==='helicoprion-sp'){
   await expect(detail.getByRole('heading',{name:ja?'化石写真':'Fossil photograph',exact:true})).toBeVisible();
   await expect(detail.locator('.rarity')).toHaveText('★★★★★★');
   await expect(detail).toContainText(ja?'ギンザメ':'chimaeras');
   await detail.getByRole('button',{name:ja?'化石写真の出典':'Source for Fossil photograph',exact:true}).click();
   await expect(page.locator('.artwork-source-modal')).toContainText('James St. John');
   await expect(page.locator('.artwork-source-modal')).toContainText('CC-BY-2.0');
   await page.keyboard.press('Escape');await expect(page.locator('.artwork-source-modal')).toHaveCount(0);
   await page.screenshot({path:`test-results/helicoprion-${language}-${width}.png`});
  }
  if(f.id==='otodus-megalodon'){await expect(detail).toContainText(ja?'化石写真':'Fossil photograph');await page.screenshot({path:`test-results/encyclopedia-new-${language}-${width}.png`});}
  if(ja && ['mytilus-galloprovincialis','magallana-gigas'].includes(f.id)) await page.screenshot({path:`test-results/shellfish-${f.id}-${width}.png`});
  expect(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);await page.keyboard.press('Escape');await expect(detail).toHaveCount(0);await expect(card).toBeFocused();
 }
 expect(await page.evaluate(()=>localStorage.getItem('typing-fishing.save'))).toBe(before);expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBe(true);
});
