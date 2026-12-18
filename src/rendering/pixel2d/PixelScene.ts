import config from '../../data/pixel2d.json';
import {DivingRenderer,divingPaths} from './DivingRenderer';
import type {SpotId} from '../../types';
import {pixelStage} from './animation';
import type {SceneSnapshot} from '../immersive/SceneController';
import {FrameMetrics} from '../immersive/QualityManager';
import {PixelAnimation} from './animation';

const wrap=(value:number,size:number)=>((value%size)+size)%size;
const sharedPaths=['gear/rod.png','gear/bobber.png','fish/shadow.png',
 ...['idle','cast','pull'].flatMap(p=>Array.from({length:p==='idle'?4:3},(_,i)=>`characters/${p}_0${i}.png`)),
 ...['blue','red','yellow','flat','squid'].flatMap(p=>Array.from({length:3},(_,i)=>`fish/${p}_0${i}.png`)),
 ...['splash','ripple','bubbles'].flatMap(p=>Array.from({length:4},(_,i)=>`effects/${p}_0${i}.png`)),
 ...Array.from({length:4},(_,i)=>`gear/reel_0${i}.png`)];
export class PixelScene {
 readonly canvas=document.createElement('canvas');readonly animation:PixelAnimation;readonly metrics=new FrameMetrics();
 private ctx:CanvasRenderingContext2D;private images=new Map<string,HTMLImageElement>();private observer:ResizeObserver;
 private disposed=false;private raf=0;private previous=0;private frames=0;private loaders=new Set<HTMLImageElement>();
 private width=1;private height=1;
 private stage:ReturnType<typeof pixelStage>;
 private divingRenderer?:DivingRenderer;
 constructor(private host:HTMLElement,private read:()=>SceneSnapshot,private reduced:boolean,private light:boolean,private onFault:()=>void,readonly spot:SpotId='pier'){
  this.stage=pixelStage(spot);
  const ctx=this.canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');this.ctx=ctx;this.animation=new PixelAnimation(reduced);if(spot==='diving')this.divingRenderer=new DivingRenderer(ctx,this.images,reduced);
  this.canvas.addEventListener('contextlost',this.contextLost);this.canvas.setAttribute('aria-hidden','true');host.appendChild(this.canvas);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
 }
 private contextLost=(event:Event)=>{event.preventDefault();if(!this.disposed)this.onFault();};
 private resize(){this.width=Math.max(1,this.host.clientWidth);this.height=Math.max(1,this.host.clientHeight);const ratio=Math.min(devicePixelRatio||1,config.maxPixelRatio);this.canvas.width=Math.round(this.width*ratio);this.canvas.height=Math.round(this.height*ratio);this.ctx.setTransform(ratio,0,0,ratio,0,0);}
 async prepare(){
  await Promise.all([this.stage.background,...sharedPaths,...(this.spot==='diving'?divingPaths:[])].map(path=>new Promise<void>((resolve,reject)=>{const image=new Image();this.loaders.add(image);image.onload=()=>{image.onload=image.onerror=null;this.loaders.delete(image);if(!this.disposed)this.images.set(path,image);resolve();};image.onerror=()=>{image.onload=image.onerror=null;this.loaders.delete(image);reject(Error('Pixel image unavailable'));};image.src=`${import.meta.env.BASE_URL}assets/pixel2d/${path}`;})));
  if(!this.disposed)this.draw(0);
 }
 startLoop(){this.previous=performance.now();const loop=(now:number)=>{if(this.disposed)return;this.raf=requestAnimationFrame(loop);const delta=(now-this.previous)/1000;if(delta<(this.light?1/config.lightFps:1/60)-.002)return;this.previous=now;try{this.draw(delta);this.metrics.add(delta*1000);if(++this.frames%30===0){const m=this.metrics.summary();Object.assign(this.host.dataset,{fps:m.fps.toFixed(1),frameP95:m.frameP95.toFixed(1)});}}catch{cancelAnimationFrame(this.raf);this.onFault();}};this.raf=requestAnimationFrame(loop);}
 private sprite(path:string,x:number,y:number,scale:number,anchorX=.5,anchorY=.5,alpha=1,flip=false){const img=this.images.get(path);if(!img)return;const ctx=this.ctx;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(flip?-scale:scale,scale);ctx.drawImage(img,-img.width*anchorX,-img.height*anchorY);ctx.restore();}
 draw(delta:number){
  const snap=this.read();this.animation.update(snap,delta);const a=this.animation,c=a.controller,t=this.reduced?0:c.time,ctx=this.ctx;
  ctx.clearRect(0,0,this.width,this.height);
  const scale=Math.min(this.width/config.width,this.height/config.height),offsetX=(this.width-config.width*scale)/2,offsetY=(this.height-config.height*scale)/2;
  ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(scale,scale);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(this.images.get(this.stage.background)!,0,0,config.width,config.height);
  const water=config.height*this.stage.waterline,footX=config.width*this.stage.footX,footY=config.height*this.stage.pierTop,s=config.characterScale;
  const diving=this.stage.mode==='diving',boat=this.stage.mode==='boat',deckAngler=boat,offscreenBoat=boat&&!deckAngler;
  const pose=a.pose,meta=config.poses[pose.name][pose.frame],left=footX-meta.foot[0]*s,top=footY-meta.foot[1]*s;
  let hand='hand'in meta&&meta.hand?{x:left+meta.hand[0]*s,y:top+meta.hand[1]*s}:null;
  if(offscreenBoat)hand={x:-12,y:water-30};
  let tip={x:0,y:0};
  if(!offscreenBoat&&'tip'in meta&&meta.tip)tip={x:left+meta.tip[0]*s,y:top+meta.tip[1]*s};
  else if(hand){const angle=this.stage.rodAngle+(this.reduced?0:c.impulse*.06);const dx=55*s,dy=-47*s;tip={x:hand.x+dx*Math.cos(angle)-dy*Math.sin(angle),y:hand.y+dx*Math.sin(angle)+dy*Math.cos(angle)};}
  let bob={x:config.width*(.68-a.progress*.22),y:water+Math.sin(t*2)*3};
  if(c.phase==='casting'){const p=Math.max(0,(c.cast-.15)/.85);bob={x:tip.x+(bob.x-tip.x)*p,y:tip.y+(water-tip.y)*p-Math.sin(p*Math.PI)*(this.reduced?0:180)};}
  const fish={x:config.width*(.80-a.progress*.27),y:config.height*(.66-a.progress*.16)};
  if(c.phase==='landing'){fish.x+=(footX+150-fish.x)*c.landing;fish.y+=(water-150-fish.y)*c.landing;bob={x:fish.x,y:fish.y};}
  // All fish and bubbles stay below the surface, except the confirmed landing animation.
  ctx.save();ctx.beginPath();ctx.rect(0,water+4,config.width,config.height-water);ctx.clip();
  for(let i=0;i<5;i++){const x=-100+wrap(i*337+t*(i%2?24:-18)+4000,config.width+200),y=water+120+(i%3)*100+Math.sin(t+i)*12;this.sprite(`fish/${['blue','red','yellow','flat','squid'][i]}_0${this.reduced?0:Math.floor(t*5+i)%3}.png`,x,y,1.05+(i%2)*.2,.5,.5,.62,i%2===1);}
  for(let i=0;i<5;i++){const y=water+wrap(i*137-t*24+3000,450);this.sprite(`effects/bubbles_0${this.reduced?0:Math.floor(t*4+i)%4}.png`,500+i*210,y,1,.5,.5,.45);}
  if(!diving&&(c.phase==='playing'||c.phase==='ready'))this.sprite('fish/shadow.png',fish.x,fish.y,1.4+a.progress*1.6,.5,.5,.78);
  ctx.restore();
  for(let i=0;i<3;i++)this.sprite(`effects/ripple_0${this.reduced?0:Math.floor(t*5+i)%4}.png`,700+i*320+Math.sin(t+i)*18,water-3+i%2*4,1.3,.5,.5,.5);
  if(!diving&&(c.phase==='ready'||c.phase==='playing')){ctx.save();ctx.beginPath();ctx.rect(0,water,config.width,config.height-water);ctx.clip();ctx.strokeStyle='#d4f6fa66';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(bob.x,bob.y);ctx.quadraticCurveTo(bob.x+20,fish.y-35,fish.x-(1.4+a.progress*1.6)*35,fish.y);ctx.stroke();ctx.restore();}
  ctx.strokeStyle='#f6faff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(tip.x,tip.y);ctx.quadraticCurveTo((tip.x+bob.x)/2,(tip.y+bob.y)/2+30*(1-c.tension),bob.x,bob.y);if(!diving&&c.phase!=='idle')ctx.stroke();
  if(!diving&&c.phase!=='landing')this.sprite('gear/bobber.png',bob.x,bob.y,1.7,.5,.8);
  else if(!diving)this.sprite('fish/shadow.png',fish.x,fish.y,1.5+a.progress,.5,.5,.85);
  if(!diving&&!offscreenBoat)this.sprite(`characters/${pose.name}_0${pose.frame}.png`,left,top,s,0,0);
  if(hand&&!diving){ctx.save();ctx.translate(hand.x,hand.y);ctx.rotate(this.stage.rodAngle+(this.reduced?0:c.impulse*.06));this.sprite('gear/rod.png',0,0,s,0,1);ctx.restore();}
  if(!diving&&hand&&c.phase==='playing')this.sprite(`gear/reel_0${((Math.floor(c.reelAngle*2)%4)+4)%4}.png`,hand.x-4,hand.y+6,.48,.5,.5);
  if(!diving&&c.splash>.05&&!this.reduced)this.sprite(`effects/splash_0${Math.min(3,Math.floor((1-c.splash)*4))}.png`,bob.x,water,1.8,.5,1,c.splash);
  if(diving)this.divingRenderer!.draw(snap,delta,this.host);
  if(c.comboPulse>.1&&!this.reduced){ctx.fillStyle='#ffd65b';for(let i=0;i<8;i++){const angle=i*Math.PI/4;ctx.fillRect(bob.x+Math.cos(angle)*(1-c.comboPulse)*90,water-30+Math.sin(angle)*(1-c.comboPulse)*60,4,4);}}
  Object.assign(this.host.dataset,{pose:pose.name,frame:String(pose.frame),event:String(a.sequence),stage:this.spot,background:this.stage.background,...(!diving?{actor:deckAngler?'boat-angler':boat?'offscreen':'angler'}:{}),rodSource:diving?'none':hand?'gear':'pose',lineStart:`${tip.x.toFixed(1)},${tip.y.toFixed(1)}`,float:`${bob.x.toFixed(1)},${bob.y.toFixed(1)}`});
  ctx.restore();
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.canvas.removeEventListener('contextlost',this.contextLost);cancelAnimationFrame(this.raf);this.observer.disconnect();for(const img of this.loaders){img.onload=img.onerror=null;img.src='';}this.loaders.clear();this.images.clear();this.canvas.width=this.canvas.height=1;this.canvas.remove();}
}
