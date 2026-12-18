import sprites from './encyclopediaPixelSprites.json';
import frames from './encyclopediaPixelFrames.json';
import layout from './encyclopediaPixelLayout.json';
export interface EncyclopediaPixelSprite {
 fishId:string;no:number;localPath:string;width:number;height:number;viewport:number[];clipPolygon?:string;generated?:boolean;contentBounds?:number[];displayViewport?:number[];contentVersion?:string;
}
export const encyclopediaPixelSprites:readonly EncyclopediaPixelSprite[]=sprites;
export const encyclopediaPixelByFishId:ReadonlyMap<string,EncyclopediaPixelSprite>=new Map(sprites.map(s=>[s.fishId,s]));
export function encyclopediaPixelSprite(fishId:string):EncyclopediaPixelSprite {
 const sprite=encyclopediaPixelByFishId.get(fishId);
 if(!sprite)throw new Error('Missing bundled encyclopedia illustration');
 return sprite;
}
export const encyclopediaPixelFrames:readonly EncyclopediaPixelSprite[]=frames;
const frameById=new Map(frames.map(f=>[f.fishId,f]));
/** The original per-species mapping is retained; display uses the complete source-sheet cell. */
export function encyclopediaPixelFrame(fishId:string):EncyclopediaPixelSprite {
 const frame=frameById.get(fishId);
 if(!frame)throw new Error('Missing bundled encyclopedia display frame');
 return frame;
}
export function pixelArtworkViewBox(frame:EncyclopediaPixelSprite):number[] {
 if(frame.generated){
  if(frame.displayViewport)return [...frame.displayViewport];
  if(!frame.contentBounds)return [...frame.viewport];
  const [x,y,w,h]=frame.contentBounds,side=Math.max(w,h)+layout.minimumPadding*2;
  // Center the complete animal with a safe inset; keep the PNG and square layout unchanged.
  return [x+(w-side)/2,y+(h-side)/2,side,side];
 }
 const [x,y,w,h]=frame.viewport,p=Math.max(layout.minimumPadding,Math.ceil(Math.max(w,h)*layout.paddingRatio));
 return [x-p,y-p,w+p*2,h+p*2];
}
