import { lazy, Suspense } from 'react';
import { useI18n } from '../../i18n/context';
import type { Fish } from '../../types';

// Keep the 200-species reference text off the initial typing-game download path.
const Facts = lazy(() => import('./SpeciesFacts').then(module => ({ default: module.SpeciesFacts })));
export function SpeciesFacts({ fish }: { fish: Fish }) {
  const { t } = useI18n();
  return <Suspense fallback={<p role="status">{t('生き物の情報を読み込んでいます。')}</p>}><Facts fish={fish} /></Suspense>;
}
