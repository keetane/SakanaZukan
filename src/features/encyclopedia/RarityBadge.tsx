import type { Fish } from '../../types';
import { useI18n } from '../../i18n/context';
import { creatureInfo } from './creatureInfo';

export function RarityBadge({ fish }: { fish: Fish }) {
  const { t } = useI18n();
  const dangerous = !!creatureInfo(fish.id)?.danger;
  return <span className={`rarity${fish.rarity === 6 ? ' rarity-six' : ''}${dangerous ? ' rarity-danger' : ''}`} aria-label={t(dangerous ? '危険生物・レアリティ {v0} / 6' : 'レアリティ {v0} / 6', { v0: fish.rarity })}>
    <span aria-hidden="true">{(dangerous ? '☠' : '★').repeat(fish.rarity)}{(dangerous ? '' : '☆').repeat(Math.max(0, (fish.rarity === 6 ? 6 : 5) - fish.rarity))}</span>
  </span>;
}
