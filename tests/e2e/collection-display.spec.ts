import {test,expect} from '@playwright/test';
const key='typing-fishing.save';
async function createProfile(page:import('@playwright/test').Page){
 await page.goto('./');await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('CollectionDisplay');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();
 await expect.poll(()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').profiles?.length,key)).toBe(1);
}
test('all lists every species with caught images open; explicit unknown preview remains usable',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await createProfile(page);
 await page.evaluate(key=>{const save=JSON.parse(localStorage.getItem(key)!);save.profiles[0].sessions=[{id:'display-fixture',endedAt:'2026-12-13T00:00:00.000Z',localDate:'2026-12-13',spotId:'pier',levelId:'JP1',durationSeconds:30,mode:'normal',correct:1,incorrect:0,maxCombo:1,points:1,accuracy:100,cpm:2,normalizedScore:2,catchRank:1,catch:{fishId:'starfish',lengthCm:25,weightKg:.5},keyStats:{a:{correct:1,incorrect:0}}}];localStorage.setItem(key,JSON.stringify(save));},key);
 await page.reload();await page.getByRole('button',{name:'魚図鑑',exact:true}).click();
 const before=await page.evaluate(key=>localStorage.getItem(key),key),filter=page.getByRole('combobox',{name:'捕獲状況',exact:true});
 await expect(page.locator('.collection-view-control,.collection-art-credits,main > .notice')).toHaveCount(0);await expect(page.locator('.fish-card')).toHaveCount(214);await expect(page.getByTestId('pixel-fish-artwork')).toHaveCount(1);await expect(page.getByTestId('locked-fish-image')).toHaveCount(213);await expect(page.getByRole('button',{name:'ヒトデの詳細',exact:true})).toBeVisible();
 await filter.selectOption('unknown');await expect(page.locator('.fish-card')).toHaveCount(213);await expect(page.locator('.fish-card:disabled')).toHaveCount(0);await expect(page.locator('.fish-card svg')).toHaveCount(213);
 await page.getByRole('button',{name:'マアジの詳細',exact:true}).click();const detail=page.locator('.fish-detail-modal');await expect(detail).not.toContainText('自己最大重量');await expect(detail.getByRole('button',{name:'画像を拡大',exact:true})).toHaveCount(0);
 const zoom=detail;await expect(zoom.getByTestId('pixel-fish-artwork')).toHaveAttribute('data-fish-id','trachurus-japonicus');await expect(zoom.getByRole('heading',{name:'写真',exact:true})).toBeVisible();
 const panels=await zoom.locator('.comparison-image').evaluateAll(els=>els.map(el=>{const b=el.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width};}));expect(panels[1].x).toBeGreaterThan(panels[0].x+panels[0].width);expect(panels[1].y).toBeCloseTo(panels[0].y,0);
 await page.screenshot({path:'test-results/collection-photo-comparison.png'});await page.keyboard.press('Escape');await filter.selectOption('all');await expect(page.locator('.fish-card')).toHaveCount(214);await expect(page.getByTestId('pixel-fish-artwork')).toHaveCount(1);await expect(page.getByTestId('locked-fish-image')).toHaveCount(213);await expect(page.locator('.collection-total')).toContainText('0.5%');expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(before);expect(errors).toEqual([]);
});
test('multiple accepted keys keep keyboard and input positions unchanged',async({page})=>{
 await page.clock.install();await createProfile(page);await page.getByRole('button',{name:'釣りにでかける',exact:true}).click();await page.locator('.level-card').nth(4).click();await page.getByRole('button',{name:'釣りをはじめる',exact:true}).click();
 const gate=page.getByRole('button',{name:'キーボードでプレイする',exact:true});if(await gate.isVisible())await gate.click();await expect(page.locator('.immersive-scene')).toHaveAttribute('data-ready','true');await page.clock.runFor(5200);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await page.getByTestId('typing-area').focus();
 let changed=false;
 for(let i=0;i<160&&!changed;i++){
  const question=await page.getByTestId('question').innerText(),alternatives=await page.locator('.keyboard-guide .key.alternative').count();
  const before=await page.locator('.immersive-input-stack').boundingBox(),keyboard=await page.locator('.keyboard-guide').boundingBox(),input=await page.getByTestId('typing-area').boundingBox();
  const next=(await page.getByTestId('next-key').innerText()).replace('␣',' ');await page.keyboard.type(next);
  if(question===await page.getByTestId('question').innerText()&&alternatives!==await page.locator('.keyboard-guide .key.alternative').count()){
   const after=await page.locator('.immersive-input-stack').boundingBox(),keyboardAfter=await page.locator('.keyboard-guide').boundingBox(),inputAfter=await page.getByTestId('typing-area').boundingBox();
   expect(after!.y).toBeCloseTo(before!.y,0);expect(after!.height).toBeCloseTo(before!.height,0);expect(keyboardAfter!.y).toBeCloseTo(keyboard!.y,0);expect(keyboardAfter!.height).toBeCloseTo(keyboard!.height,0);expect(inputAfter!.y).toBeCloseTo(input!.y,0);changed=true;
  }
 }
 expect(changed).toBe(true);await expect(page.locator('.keyboard-alternatives')).toHaveCount(0);await page.screenshot({path:'test-results/stable-keyboard.png'});
});
