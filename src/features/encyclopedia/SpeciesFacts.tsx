import { useId, useState } from 'react';
import { Modal } from '../../components/Modal';
import { speciesDetailsById, sizeBasisLabels, formatBiologicalLengthRange, formatBiologicalMassRange } from '../../data/speciesDetails';
import { useI18n } from '../../i18n/context';
import type { Fish } from '../../types';
import { SourceLink } from '../credits/Artwork';

export function SpeciesFacts({ fish }: { fish: Fish }) {
  const { t, language, fishDescription, fishName } = useI18n();
  const [showSources, setShowSources] = useState(false);
  const headingId = useId();
  const facts = speciesDetailsById.get(fish.id);
  if (!facts) return null;
  const databases = [...new Set(facts.sources.map(source => source.name).filter(name => name === 'FishBase' || name === 'SeaLifeBase'))];
  return <section className="species-facts" aria-labelledby={headingId} data-testid="species-facts" data-fish-id={fish.id}>
    <div className="species-facts-heading">
      <h3 id={headingId}>{t('生き物の情報')}</h3>
      <button type="button" className="artwork-source-link" aria-haspopup="dialog" onClick={() => setShowSources(true)}>{t('生態情報の出典')}</button>
    </div>
    <dl className="species-measurements">
      <div><dt>{t('大きさ')}</dt><dd>
        {facts.sizes.length ? facts.sizes.map((size, index) => <div className="species-measurement" key={index}>
          <span>{t(size.kind === 'maximum' ? '報告されている最大値' : size.kind === 'common' ? 'よく見られる大きさ（出典値）' : size.kind === 'estimated' ? '復元研究の推定値' : '資料の参考値')}</span>
          <strong>{formatBiologicalLengthRange(size.cm, size.maxCm, language)}</strong>
          <span>{t(sizeBasisLabels[size.basis])}</span>
          {size.note && <p>{size.note[language]}</p>}
        </div>) : <p className="species-unconfirmed">{t('確認できた数値はまだありません。')}</p>}
      </dd></div>
      <div><dt>{t('体重')}</dt><dd>
        {facts.mass ? <div className="species-measurement">
          <span>{t(facts.mass.kind === 'published' ? '公表されている体重の記録' : facts.mass.kind === 'common' ? 'ふだんの重さの目安（出典値）' : facts.mass.kind === 'estimated' ? '体重の目安（推定）' : '資料の参考値')}</span>
          <strong>{facts.mass.text?.[language] ?? (facts.mass.kg == null ? '' : formatBiologicalMassRange(facts.mass.kg, facts.mass.maxKg, language))}</strong>
          {facts.mass.note && <p>{facts.mass.note[language]}</p>}
        </div> : <p className="species-unconfirmed">{facts.massUnconfirmed?.[language] ?? t('確認できた数値はまだありません。')}</p>}
      </dd></div>
    </dl>
    <p className="small-note species-size-note">{t('大きさと体重は資料の参考値です。同じ個体の値とは限らず、年齢・性別・地域で変わります。最大値はふだんの大きさではありません。')}</p>
    <div className="species-story species-season" data-testid="species-season" data-kind={facts.season.kind}><h4>{t('釣れる時期')}</h4><p>{facts.season.summary[language]}</p><p className="small-note">{facts.season.region[language]}</p></div>
    <div className="species-story"><h4>{t('生息地')}</h4><p>{facts.habitat[language]}</p></div>
    <div className="species-story"><h4>{t('特徴')}</h4><p>{fishDescription(fish)}</p></div>
    <div className="species-story"><h4>{t('豆知識・観察のヒント')}</h4><p>{facts.episode[language]}</p></div>
    {showSources && <Modal title={t('{v0}の生態情報の出典', { v0: fishName(fish) })} onClose={() => setShowSources(false)} className="species-source-modal">
      <p>{t('大きさ・体重・生息地・釣れる時期の参考資料です。説明は子ども向けに短くまとめています。')}</p>
      <ul className="species-source-list">{facts.sources.map(source => <li key={source.url}>
        <SourceLink href={source.url}>{source.name}</SourceLink>
        {source.referenceIds.length > 0 && <p className="small-note">{t('資料ページ内の参照番号：{v0}', { v0: source.referenceIds.join(', ') })}</p>}
      </li>)}</ul>
      {databases.map(name => <p key={name}><SourceLink href={name === 'FishBase' ? 'https://www.fishbase.se/' : 'https://sealifebase.nrm.se/search.php'}>{name}</SourceLink> · <SourceLink href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</SourceLink><br />{t('数値・分布の参照元。データの非営利利用条件が適用され、ゲーム本体や画像のライセンスとは別です。')}</p>)}
      <p className="small-note">{t('資料確認日：{v0}', { v0: facts.checkedAt })}</p>
      <p className="small-note">{t('推定値には計算条件や復元方法を注記しています。未確認の体重は、ゲームの設定値で補っていません。生息地は全分布を網羅するものではありません。資料への接続はリンクを開いたときだけ行われます。')}</p>
    </Modal>}
  </section>;
}
