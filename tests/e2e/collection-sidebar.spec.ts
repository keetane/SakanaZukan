import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const en=JSON.parse(readFileSync('src/i18n/en.json','utf8')) as Record<string,string>;
const fish=JSON.parse(readFileSync('src/data/fish.json','utf8')) as {spotIds:string[];rarity:number}[];
for(const width of [1365,390])for(const language of ['ja','en'])test(`collection sidebar and supplied icons in ${language} at ${width}px`,async({page})=>{
  const t=(key:string)=>language==='en'?en[key]??key:key,requests:string[]=[],errors:string[]=[];
  page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:1000});await page.goto('./');if(language==='en')await page.getByTestId('language-switch').first().selectOption('en');
  const favicon=page.locator('head link[rel="icon"]');await expect(favicon).toHaveAttribute('type','image/png');
  const url=new URL((await favicon.getAttribute('href'))!,page.url());expect(url.pathname).toBe('/ocean/assets/icons/fishing-favicon.png');
  const response=await page.request.get(url.href);expect(response.status()).toBe(200);expect(response.headers()['content-type']).toContain('image/png');expect(createHash('sha256').update(await response.body()).digest('hex')).toBe(createHash('sha256').update(readFileSync('public/assets/icons/fishing-favicon.png')).digest('hex'));
  await expect(page.locator('.brand-icon img')).toHaveAttribute('src',/assets\/icons\/fishing.png$/);await expect.poll(()=>page.locator('.brand-icon img').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBe(512);
  await page.getByRole('button',{name:t('船長をつくる'),exact:true}).click();await page.getByLabel(t('ニックネーム')).fill('SidebarReview');await page.getByRole('button',{name:t('この船長ではじめる'),exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('typing-fishing.save')??'{}').profiles?.length)).toBe(1);
  await page.getByRole('button',{name:t('魚図鑑'),exact:true}).click();await expect(page.locator('.fish-card')).toHaveCount(fish.length);await expect(page.getByTestId('pixel-fish-artwork')).toHaveCount(0);await page.getByRole('combobox',{name:t('捕獲状況'),exact:true}).selectOption('unknown');await expect(page.locator('.fish-card')).toHaveCount(fish.length);
  const before=await page.evaluate(()=>localStorage.getItem('typing-fishing.save'));
  const aside=page.getByRole('complementary',{name:t('図鑑の絞り込み')});await expect(aside).toBeVisible();
  const sidebar=await aside.boundingBox(),grid=await page.locator('.fish-grid').boundingBox();
  if(width>680)expect(sidebar!.x+sidebar!.width).toBeLessThan(grid!.x);else expect(sidebar!.y+sidebar!.height).toBeLessThan(grid!.y);
  const labels=await aside.locator('label').all();let previous=0;for(const label of labels){const box=await label.boundingBox();expect(box!.y).toBeGreaterThan(previous);previous=box!.y+box!.height;}
  await aside.getByRole('combobox',{name:t('釣り場'),exact:true}).selectOption('diving');await expect(page.locator('.fish-card')).toHaveCount(fish.filter(f=>f.spotIds.includes('diving')).length);
  await aside.getByRole('combobox',{name:t('レアリティ'),exact:true}).selectOption('1');await expect(page.locator('.fish-card')).toHaveCount(fish.filter(f=>f.spotIds.includes('diving')&&f.rarity===1).length);
  await aside.getByRole('combobox',{name:t('捕獲状況'),exact:true}).selectOption('caught');await expect(page.locator('.fish-card')).toHaveCount(0);await expect(page.getByText(t('この条件の生き物はまだいません。条件を変えてみよう。'),{exact:true})).toBeVisible();
  await aside.getByRole('combobox',{name:t('釣り場'),exact:true}).selectOption('all');await aside.getByRole('combobox',{name:t('レアリティ'),exact:true}).selectOption('all');await aside.getByRole('combobox',{name:t('捕獲状況'),exact:true}).selectOption('all');await expect(page.locator('.fish-card')).toHaveCount(fish.length);await expect(page.getByTestId('locked-fish-image')).toHaveCount(fish.length);await aside.getByRole('combobox',{name:t('捕獲状況'),exact:true}).selectOption('unknown');await expect(page.locator('.fish-card')).toHaveCount(fish.length);
  await aside.scrollIntoViewIfNeeded();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/sidebar-${language}-${width}.png`});
  expect(await page.evaluate(()=>localStorage.getItem('typing-fishing.save'))).toBe(before);expect(errors).toEqual([]);expect(requests.every(u=>new URL(u).origin==='http://127.0.0.1:4173')).toBe(true);
});
