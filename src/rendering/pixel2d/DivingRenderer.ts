import config from '../../data/pixelDiving.json';
import scene from '../../data/pixel2d.json';
import type {SceneSnapshot} from '../immersive/SceneController';
import {DivingAnimation,type DivingAsset} from './DivingAnimation';
export const divingPaths=Object.values(config.assets).map(a=>a.path);
export class DivingRenderer {
 readonly animation:DivingAnimation;
 private hudClearance=0;
 constructor(private ctx:CanvasRenderingContext2D,private images:Map<string,HTMLImageElement>,reduced:boolean){this.animation=new DivingAnimation(reduced);}
 private sprite(key:DivingAsset,x:number,y:number,width:number,anchor:number[]=[.5,.5],angle=0,alpha=1){
  const asset=config.assets[key],img=this.images.get(asset.path);if(!img)return;
  const [sx,sy,sw,sh]=asset.viewport,ctx=this.ctx,h=width*sh/sw;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.drawImage(img,sx,sy,sw,sh,-anchor[0]*width,-anchor[1]*h,width,h);ctx.restore();
 }
 draw(s:SceneSnapshot,delta:number,host:HTMLElement){
  const a=this.animation;a.update(s,delta);const t=a.reduced?0:a.time,c=config.layout,p=config.pose,W=scene.width,H=scene.height;
  // All seven supplied catchable sprites can be reused independently as reef decoration.
  for(const [i,item] of config.ambient.entries())this.sprite(item.asset as DivingAsset,W*item.x+(a.reduced?0:Math.sin(t*.5+i)*5),H*item.y+(item.asset==='parrotfish_tropical'?Math.sin(t*.8)*8:0),item.width,[.5,.5],0,.8);
  const landing=s.phase==='landing',attack=landing&&(a.phase==='aim'||a.phase==='thrust'||a.phase==='recover');
  const embedded=attack&&p.embeddedAttackSpear;
  const key=(embedded?p.attack:p.idle) as DivingAsset,anchor=embedded?p.attackAnchor:p.idleAnchor;
  const width=c.diverWidth*(embedded?p.attackWidthRatio:1),asset=config.assets[key],height=width*asset.viewport[3]/asset.viewport[2];
  const diverX=host.clientWidth>c.compactMinWidth&&host.clientWidth<=c.compactMaxWidth?c.compactDiverX:c.diverX;
  let x=W*(diverX+(a.reduced?0:a.progress*c.approachX))-(a.reduced?0:a.mistake*c.missRetreat),y=H*c.diverY+(a.reduced?0:Math.sin(t*1.5)*5);
  // A height-fitted scene can be narrower than its HUD. Keep both swim and attack poses clear.
  const game=host.closest<HTMLElement>('.diving-game');
  if(game&&game.clientWidth>c.compactMinWidth){
   const hud=game.querySelector<HTMLElement>('.immersive-input-stack')?.getBoundingClientRect(),area=host.getBoundingClientRect();
   if(hud?.width&&area.width)this.hudClearance=Math.max(0,(hud.right+20-area.left)*W/area.width);
   x=Math.max(x,this.hudClearance+anchor[0]*width);
  }else this.hudClearance=0;
  const target={x:W*c.targetX+(a.reduced?0:Math.sin(t*.8)*5),y:H*c.targetY+(a.reduced?0:Math.sin(t*.9)*4)};
  const point=(uv:number[])=>({x:x+(uv[0]-anchor[0])*width,y:y+(uv[1]-anchor[1])*height});
  let tip=embedded?point(p.attackTip):point(p.idleHand);
  if(!embedded)tip={x:tip.x+(p.gearTip[0]-p.gearGrip[0])*p.gearWidth,y:tip.y+(p.gearTip[1]-p.gearGrip[1])*p.gearWidth*config.assets.speargun_basic.viewport[3]/config.assets.speargun_basic.viewport[2]};
  target.x=Math.min(W-c.targetWidth/2-8,Math.max(target.x,tip.x+20));
  const lunge=landing&&!a.reduced?a.thrust*(1-a.recovery):0;
  const dx=(target.x-tip.x)*lunge,dy=(target.y-tip.y)*lunge;x+=dx;y+=dy;tip={x:tip.x+dx,y:tip.y+dy};
  const wobble=a.reduced?0:Math.sin(t*25)*a.mistake*.10;
  this.sprite(key,x,y,width,anchor,wobble);
  if(!embedded){const hand=point(p.idleHand);this.sprite(p.gear as DivingAsset,hand.x,hand.y,p.gearWidth,p.gearGrip,wobble);}
  const attached=landing&&a.landingTime>=config.timing.contact,targetPos=attached&&!a.reduced?tip:target;
  const opacity=landing?Math.max(0,1-a.recovery):1;
  if(a.target)this.sprite(a.target.asset,targetPos.x,targetPos.y,c.targetWidth,[.5,.5],a.reduced?0:Math.sin(t*2)*.04,opacity);
  if(attached&&!a.reduced&&a.recovery<1){const ctx=this.ctx;ctx.save();ctx.strokeStyle='#c6f6ff';ctx.lineWidth=2;for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(targetPos.x+(i-2)*9,targetPos.y-a.recovery*(35+i*8),3+i%3,0,Math.PI*2);ctx.stroke();}ctx.restore();}
  Object.assign(host.dataset,{actor:'diver',divePhase:a.phase,diverAsset:key,spearSource:embedded?'attack-sprite':'independent',targetAsset:a.target?.asset??'none',targetFishId:a.targetFishId??'',targetRepresentation:a.target?.representation??'none',diveMistake:a.mistake.toFixed(3),diveX:x.toFixed(1),diverBounds:`${x-anchor[0]*width},${y-anchor[1]*height},${width},${height}`,spearTip:`${tip.x.toFixed(1)},${tip.y.toFixed(1)}`,targetPosition:`${targetPos.x.toFixed(1)},${targetPos.y.toFixed(1)}`});
 }
}
