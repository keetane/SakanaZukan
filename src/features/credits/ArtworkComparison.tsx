import { useState } from 'react';
import type { Fish } from '../../types';
import { useI18n } from '../../i18n/context';
import { PixelFishArtwork } from '../encyclopedia/PixelArtwork';
import { FishArtwork } from './Artwork';
import { ArtworkSourceDialog } from './ArtworkDialogs';
import { artworkByFishId } from './assets';
import { creatureInfo } from '../encyclopedia/creatureInfo';

export function ArtworkComparison({ fish }: { fish: Fish }) {
  const { t, fishName } = useI18n();
  const [source, setSource] = useState<'pixel' | 'reference' | null>(null);
  const extinct = !!creatureInfo(fish.id)?.extinct;
  const photo = artworkByFishId.get(fish.id)?.mediaType === 'photo';
  const referenceLabel = t(extinct ? '化石写真' : photo ? '写真' : '資料図版');
  return <>
    <div className="artwork-comparison creature-comparison">
      <figure data-artwork-kind="pixel">
        <figcaption><h3>{t('ドット絵')}</h3><button type="button" className="artwork-source-link" aria-label={t('{v0}の出典', { v0: t('ドット絵') })} aria-haspopup="dialog" onClick={() => setSource('pixel')}>{t('出典')}</button></figcaption>
        <div className="comparison-image"><PixelFishArtwork fish={fish} label={`${fishName(fish)} · ${t('ドット絵')}`} /></div>
      </figure>
      <figure data-artwork-kind="reference">
        <figcaption><h3>{referenceLabel}</h3><button type="button" className="artwork-source-link" aria-label={t('{v0}の出典', { v0: referenceLabel })} aria-haspopup="dialog" onClick={() => setSource('reference')}>{t('出典')}</button></figcaption>
        <div className="comparison-image"><FishArtwork fish={fish} label={`${fishName(fish)} · ${referenceLabel}`} /></div>
      </figure>
    </div>
    {extinct && <p className="small-note">{t('絶滅した生き物です。ドット絵は復元イラスト、右側は化石の写真です。')}</p>}
    {!photo && <p className="small-note">{t('この生き物の写真は未収録のため、資料図版を表示しています。')}</p>}
    {source && <ArtworkSourceDialog fish={fish} pixel={source === 'pixel'} onClose={() => setSource(null)} />}
  </>;
}
