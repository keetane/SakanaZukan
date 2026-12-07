import type { StoredAssessment, LevelId, PlayerProfile } from "../../types";
import { useI18n } from "../../i18n/context";
import { trackLevels } from "./assessment";

export function AssessmentResult({ result, saving, unsaved, disabled, onPractice, onRetry, onSetup }: { result: StoredAssessment; saving: boolean; unsaved: boolean; disabled: boolean; onPractice: (level: LevelId) => void; onRetry: () => void; onSetup: () => void }) {
  const { t, levels } = useI18n();
  const label = (id: LevelId) => levels.find(level => level.id === id)?.name ?? id;
  const adaptive = "responses" in result;
  const last = !adaptive ? result.stages.at(-1)! : null;
  return <main id="main" className="page assessment-page">
    <div className="page-heading"><div><span className="eyebrow">YOUR NEXT STEP</span><h1>{t("レベル測定の結果")}</h1><p>{result.track === "ja" ? t("日本語の測定結果") : t("英語の測定結果")}</p></div></div>
    <section className="panel assessment-recommendation" aria-label={t("おすすめレベル")}>
      <p>{t("おすすめレベル")}</p><h2 data-testid="recommended-level" data-level-id={result.recommendedLevelId ?? ""}>{result.recommendedLevelId ? label(result.recommendedLevelId) : t("今回は判定できませんでした")}</h2>
      <p>{result.recommendedLevelId === null ? t("入力が少なかったため、最初のレベルから練習するか、もう一度測ってみよう。") : adaptive ? t("終盤の回答レベルから、落ち着いたあたりのレベルを選びました。") : last!.passed ? t("いちばん上の段階までクリアしました。このレベルで練習を続けよう。") : result.stages.length === 1 ? t("まずはこのレベルで、正確に打つことから始めよう。") : t("難しくなる直前のレベルが、今回のおすすめです。")}</p>
      <p className="small-note">{t("短い測定による練習の目安です。調子によって結果は変わります。練習レベルはいつでも選び直せます。")}</p>
      <button className="button primary" disabled={disabled} onClick={() => onPractice(result.recommendedLevelId ?? trackLevels(result.track)[0])}>{result.recommendedLevelId ? t("おすすめレベルで練習する") : t("最初のレベルから練習する")}</button>
    </section>
    {adaptive ? <section className="panel"><h2>{t("測定の推移")}</h2>
      <p>{t("測定時間 {v0}秒 · 回答 {v1}問", { v0: result.criteria.durationSeconds, v1: result.responses.length })}</p>
      <p>{t("終了時：{v0} · 最高到達：{v1}", { v0: label(result.finalLevelId), v1: label(result.peakLevelId) })}</p>
      <p className="small-note">{t("直近{v0}問の回答レベルの中央値（偶数なら低い側）を目安にします。{v1}問未満では判定しません。", { v0: result.criteria.settlingResponses, v1: result.criteria.minimumResponses })}</p>
      <div className="assessment-table-wrap"><table className="assessment-table"><thead><tr><th>{t("レベル")}</th><th>{result.criteria.version === 3 ? t("誤入力なしで完答") : t("正解した問題")}</th><th>{result.criteria.version === 3 ? t("誤入力ありで完答") : t("不正解の問題")}</th></tr></thead><tbody>{trackLevels(result.track).map(id => <tr key={id}><th>{label(id)}</th><td>{result.responses.filter(r => r.levelId === id && r.outcome === "correct").length}</td><td>{result.responses.filter(r => r.levelId === id && r.outcome === "incorrect").length}</td></tr>)}</tbody></table></div>
    </section> : <>
    <section className="panel"><h2>{t("段階ごとの結果")}</h2>
      <p className="small-note">{t("次へ進む目安：正解率{v0}%以上、正解キー{v1}回以上、段階ごとの速度を満たすこと。", { v0: result.criteria.minimumAccuracy, v1: result.criteria.minimumCorrectKeys })}</p>
      <div className="assessment-table-wrap"><table className="assessment-table"><thead><tr><th>{t("レベル")}</th><th>{t("正解率")}</th><th>{t("速度 / 目安 (CPM)")}</th><th>{t("判定")}</th></tr></thead><tbody>{result.stages.map(stage => <tr key={stage.levelId}><th>{label(stage.levelId)}</th><td>{stage.accuracy.toFixed(1)}%</td><td>{stage.cpm.toFixed(1)} / {stage.minimumCpm}</td><td>{stage.passed ? t("クリア") : stage.correct + stage.incorrect < result.criteria.minimumCorrectKeys ? t("入力が少なめ") : t("練習してみよう")}</td></tr>)}</tbody></table></div>
    </section>
    </>}
    <p role="status">{saving ? t("保存中…") : unsaved ? t("この結果はまだ保存されていません。") : t("このブラウザに保存しました")}</p>
    <div className="result-actions"><button className="button secondary" disabled={disabled} onClick={onRetry}>{t("もう一度測る")}</button><button className="button secondary" disabled={disabled} onClick={onSetup}>{t("練習の準備に戻る")}</button></div>
  </main>;
}
export function AssessmentHistory({ profile, onPractice }: { profile: PlayerProfile; onPractice?: (level: LevelId) => void }) {
  const { t, levels, formatDateTime } = useI18n();
  const records = [...(profile.assessments ?? [])].reverse().slice(0, 10);
  return <section className="panel assessment-history"><h2>{t("レベル測定の記録")}</h2>
    {!records.length ? <p>{t("測定の記録はまだありません。練習モードの「レベル測定」から始められます。")}</p> : <><p className="small-note">{t("最近10回の測定を表示しています。釣果や通常練習の成績とは別の記録です。")}</p><ul>{records.map(record => <li key={record.id}><span>{formatDateTime(record.endedAt)} · {record.track === "ja" ? t("日本語") : t("英語")}</span><strong>{record.recommendedLevelId ? levels.find(level => level.id === record.recommendedLevelId)?.name : t("入力不足で判定できず")}</strong>{onPractice && record.recommendedLevelId && <button className="text-button" onClick={() => onPractice(record.recommendedLevelId!)}>{t("このレベルで練習")}</button>}</li>)}</ul></>}
  </section>;
}
