// Local, synthetic profiles only. No production/user browser context is opened.
import { chromium, expect } from '@playwright/test';
import { startLauncherServer } from '../macos/server.mjs';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const server=await startLauncherServer({root:'dist',port:0}),origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({channel:'chrome',headless:true});const results=[];
const percentile=(a,p)=>{const sorted=[...a].sort((a,b)=>a-b);return sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]??null;};
try{
 for(const quality of ['high','standard','light']){
  const context=await browser.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:1});const page=await context.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));await page.goto(origin);
  await page.getByRole('button',{name:'船長をつくる',exact:true}).click();await page.getByLabel('ニックネーム').fill('PerfReview');await page.getByRole('button',{name:'この船長ではじめる',exact:true}).click();await expect(page.getByText('こんにちは、PerfReview船長。')).toBeVisible();
  await page.evaluate(quality=>{const k='typing-fishing.save',d=JSON.parse(localStorage.getItem(k));d.profiles[0].unlockedSpotIds=['pier','rocks'];d.profiles[0].settings.renderQuality=quality;localStorage.setItem(k,JSON.stringify(d));},quality);await page.reload();
  await page.getByRole('button',{name:'釣りにでかける',exact:true}).click();await page.locator('.spot-card').filter({hasText:'磯'}).click();await page.getByRole('button',{name:'90秒',exact:true}).click();
  const loadStart=Date.now();await page.getByRole('button',{name:'釣りをはじめる',exact:true}).click();await expect(page.locator('.immersive-scene')).toHaveAttribute('data-ready','true',{timeout:20000});const sceneReadyMs=Date.now()-loadStart;
  await expect(page.locator('.immersive-scene')).toHaveAttribute('data-renderer','3d');await expect(page.getByTestId('typing-area')).toBeFocused({timeout:10000});await page.waitForTimeout(1000);
  await page.evaluate(()=>{window.frameSamples=[];window.inputSamples=[];window.domSamples=[];let last=performance.now();const frame=now=>{window.frameSamples.push(now-last);last=now;if(window.frameSamples.length<600)requestAnimationFrame(frame);};requestAnimationFrame(frame);const area=document.querySelector('[data-testid="typing-area"]');let pending=null;area.addEventListener('keydown',()=>{pending=performance.now();},{capture:true});new MutationObserver(()=>{if(pending===null)return;const at=pending;pending=null;window.domSamples.push(performance.now()-at);requestAnimationFrame(()=>window.inputSamples.push(performance.now()-at));}).observe(area,{subtree:true,childList:true,characterData:true});});
  for(let i=0;i<80;i++){const key=await page.getByTestId('next-key').innerText();await page.keyboard.type(key==='␣'?' ':key);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(null))));}
  await page.waitForTimeout(2600);
  const measured=await page.evaluate(()=>{const el=document.querySelector('[data-testid="webgl-scene"]'),canvas=el.querySelector('canvas'),gl=canvas.getContext('webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');return {canvas:{width:canvas.width,height:canvas.height},metrics:{...el.dataset},rafSamples:window.frameSamples,inputSamples:window.inputSamples,domSamples:window.domSamples,gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'not exposed',resourceBytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.decodedBodySize,0),resources:performance.getEntriesByType('resource').map(e=>({name:new URL(e.name).pathname,bytes:e.decodedBodySize}))};});
  const frameTimes=measured.rafSamples.filter(n=>n>0);const result={quality,viewport:{width:1600,height:1000},devicePixelRatio:1,sceneReadyMs,canvas:measured.canvas,sceneFps:Number(measured.metrics.fps),sceneFrameP95:Number(measured.metrics.frameP95),browserRafFps:1000/(frameTimes.reduce((a,b)=>a+b,0)/frameTimes.length),inputSamples:measured.inputSamples.length,inputToNextFrameP95:percentile(measured.inputSamples,.95),inputToDomMutationP95:percentile(measured.domSamples,.95),gpu:measured.gpu,initialSceneDecodedBytes:measured.resourceBytes,requestsOnlyLoopback:requests.every(url=>new URL(url).origin===origin),errors,resources:measured.resources};
  await page.screenshot({path:`docs/previews/3d-rocks-${quality}-measured.png`,fullPage:true});await page.getByRole('button',{name:'一時停止',exact:true}).click();await page.getByRole('button',{name:'中断して戻る（記録しない）',exact:true}).click();await expect(page.locator('.webgl-mount canvas')).toHaveCount(0);
  results.push(result);console.log(JSON.stringify({...result,resources:undefined}));await context.close();
 }
 let cpu=process.arch;try{if(process.platform==='darwin')cpu=execFileSync('/usr/sbin/sysctl',['-n','machdep.cpu.brand_string'],{encoding:'utf8'}).trim();}catch{}
 writeFileSync('docs/immersive-performance.json',JSON.stringify({date:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Tokyo'}),platform:process.platform,arch:process.arch,cpu,browser:'Installed Google Chrome, headless; fresh context per quality',method:'Actual wall-clock time. 80 keydowns, event capture to typing DOM mutation then next requestAnimationFrame; GPU presentation itself is not measured. Browser RAF and scene RAF sampled separately. No recording during measurement.',results},null,2)+'\n');
}finally{await browser.close();await new Promise(r=>server.close(r));}
