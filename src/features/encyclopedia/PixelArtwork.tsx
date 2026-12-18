import type {Fish} from '../../types';
import {useId} from 'react';
import {encyclopediaPixelSprite,encyclopediaPixelFrame,pixelArtworkViewBox} from '../../data/encyclopediaPixelSprites';
import {useI18n} from '../../i18n/context';
import {SourceLink} from '../credits/Artwork';

export function PixelFishArtwork({fish,decorative=false,label}:{fish:Fish;decorative?:boolean;label?:string}){
 const {fishName}=useI18n(),sprite=encyclopediaPixelFrame(fish.id),clipId=useId(),box=pixelArtworkViewBox(sprite);
 const [x,y,width,height]=sprite.viewport;
 return <svg className="pixel-species-art" data-testid="pixel-fish-artwork" data-fish-id={fish.id} data-sprite-no={sprite.no} data-source-frame={sprite.viewport.join(' ')} viewBox={box.join(' ')} width={box[2]} height={box[3]} preserveAspectRatio="xMidYMid meet" role={decorative?undefined:'img'} aria-label={decorative?undefined:label??fishName(fish)} aria-hidden={decorative||undefined} overflow="hidden">
  <defs><clipPath id={clipId}>{sprite.clipPolygon?<polygon points={sprite.clipPolygon}/>:<rect x={x} y={y} width={width} height={height}/>}</clipPath></defs>
  <image clipPath={`url(#${clipId})`} href={`${import.meta.env.BASE_URL}${sprite.localPath}${sprite.contentVersion ? `?v=${sprite.contentVersion}` : ''}`} width={sprite.width} height={sprite.height}/>
 </svg>;
}
export function PixelArtworkCredit({fish,as:Tag='figcaption'}:{fish?:Fish;as?:'figcaption'|'div'}){
 const {t}=useI18n(),sprite=fish?encyclopediaPixelSprite(fish.id):null;
 return <Tag className="artwork-credit pixel-artwork-credit">
  <span>{t('画像出典：')}{t(sprite?.generated?'AI生成の個別ドット絵':'利用者提供の図鑑ドット絵')}</span>
  <span>{sprite?.generated?'OpenAI image_gen':'SakanaZukan_2D_pixel_encyclopedia_assets_for_Codex'}</span>
  {sprite&&<span>{t('対応番号 {v0}',{v0:String(sprite.no).padStart(3,'0')})} · {sprite.localPath.split('/').at(-1)}</span>}
  {fish&&!sprite?.generated&&<span>{t('元シート：{v0}',{v0:encyclopediaPixelFrame(fish.id).localPath.split('/').at(-1)!})}</span>}
  {!sprite?.generated&&<span>{t('原作者・原ライセンスの詳細は提供資料に記載されていません。')}</span>}
  <span>UNLICENSED · {t('本プロジェクトから別途の再利用ライセンスは付与していません。')}</span>
  <span>{t(sprite?.generated?'画像生成で1種類ずつ作成。全キャンバスを縮小し、透過の余白を追加しています。シートからの切り出しはありません。':'提供PNGは無改変で同梱し、元シートの表示範囲と余白・拡大縮小だけを調整しています。')}</span>
  <SourceLink href={`${import.meta.env.BASE_URL}ATTRIBUTIONS.json`}>{t('全素材・ソフトウェアの権利表示')}</SourceLink>
 </Tag>;
}
