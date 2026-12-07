import { useEffect, useRef, useState } from "react";
import type { AdaptiveAssessmentRecord, Duration, Language, PlayerProfile } from "../../types";
import { useI18n } from "../../i18n/context";
import { Modal } from "../../components/Modal";
import { KeyboardGuide } from "../typing/KeyboardGuide";
import { GameAudio } from "../../audio/audio";
import { LevelAssessment, trackLevels } from "./assessment";
import { highestUnlockedSpot } from "../statistics/aggregate";
import { ImmersiveScene } from "../../rendering/immersive/ImmersiveScene";
import { QuestionMeaning } from "../typing/QuestionMeaning";

export function AssessmentView({ track, duration, profile, onFinish, onAbort }: { track: Language; duration: Duration; profile: PlayerProfile; onFinish: (result: AdaptiveAssessmentRecord) => void; onAbort: () => void }) {
  const { t, levels, spots } = useI18n();
  const [backgroundSpot] = useState(() => highestUnlockedSpot(profile));
  const [sceneIssue, setSceneIssue] = useState(false);
  const [mediaReduced, setMediaReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [run] = useState(() => new LevelAssessment(track, duration));
  const [, render] = useState(0);
  const input = useRef<HTMLDivElement>(null), audio = useRef<GameAudio | null>(null), delivered = useRef(false);
  useEffect(() => {
    const sound = new GameAudio(); sound.configure(profile.settings, backgroundSpot); audio.current = sound;
    run.start(); input.current?.focus(); sound.start(); let frame = 0, previous = run.phase, last = 0;
    const pause = () => { run.pause(); sound.stop(); render(n => n + 1); };
    const visibility = () => { if (document.hidden) pause(); };
    const draw = (now: number) => {
      run.advance();
      if (document.hidden || !document.hasFocus()) run.pause();
      if (previous !== run.phase) {
        if (run.phase === "playing" || run.phase === "waiting") input.current?.focus();
        previous = run.phase;
      }
      if (now - last >= 80) { render(n => n + 1); last = now; }
      if (run.phase === "complete" && !delivered.current) {
        delivered.current = true; sound.stop(); onFinish(run.complete()!);
      } else frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    window.addEventListener("blur", pause); document.addEventListener("visibilitychange", visibility);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("blur", pause); document.removeEventListener("visibilitychange", visibility); sound.dispose(); };
  }, [run]);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setMediaReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  const levelName = levels.find(level => level.id === run.levelId)?.name ?? run.levelId;
  const abort = () => { run.abort(); onAbort(); };
  return <main id="main" className="page assessment-page">
    <div className="assessment-background" data-testid="assessment-background" data-spot-id={backgroundSpot} aria-hidden="true">
      <ImmersiveScene spot={backgroundSpot} quality={profile.settings.renderQuality ?? "auto"} reducedMotion={mediaReduced || !!profile.settings.reducedMotion} retry={0}
        read={() => ({phase:"ready", points:0, correct:0, incorrect:0, combo:0, reel:0, paused:run.paused})}
        onReady={() => {}}
        onFault={() => { setSceneIssue(true); run.pause(); audio.current?.stop(); render(n => n + 1); }} />
    </div>
    <div className="page-heading"><div><span className="eyebrow">FIND YOUR TYPING LEVEL</span><h1>{t("レベル測定")}</h1><p>{track === "ja" ? t("日本語の練習レベルを測定中") : t("英語の練習レベルを測定中")}</p></div>
      <button className="button secondary" disabled={run.paused} onClick={() => { run.pause(); audio.current?.stop(); render(n => n + 1); }}>{t("一時停止")}</button>
    </div>
    <section className="panel assessment-stage">
      <div className="assessment-stage-heading"><h2 data-testid="assessment-level" data-level-id={run.levelId}>{levelName}</h2><span>{t("レベル {v0} / {v1}", { v0: run.index + 1, v1: trackLevels(track).length })}</span></div>
      <progress value={run.index + 1} max={trackLevels(track).length} aria-label={t("現在の測定レベル")} />
      <p className="small-note">{t("間違えても、最後まで入力してから次の問題へ進みます。間違いなしなら1レベル上がり、1回でも誤入力があれば1レベル下がります。時間は問題が変わっても続きます。")}</p>
      <p className="assessment-background-label">{t("測定の背景：{v0}", {v0:spots.find(spot => spot.id === backgroundSpot)?.name})}</p>
      <p role="status" aria-live="polite" data-testid="assessment-answered">{t("回答済み {v0}問 · 現在 {v1}", { v0: run.responses.length, v1: levelName })}</p>
        <div className="assessment-live"><span>{t("残り")} <strong data-testid="assessment-time">{Math.ceil(run.clock.remaining / 1000)}</strong> {t("秒")}</span><span>{t("正解")} {run.correct}</span><span>{t("誤入力")} {run.incorrect}</span><span>{t("正解率")} {run.accuracy.toFixed(1)}%</span></div>
        {run.questionHadMistake && <p role="status" data-testid="assessment-mistake">{t("間違えても大丈夫。続けて最後まで入力しよう。")}</p>}
        {run.phase === "waiting" && <p className="assessment-ready" role="status" data-testid="assessment-ready">{t("最初の文字を打つとスタートします。")}</p>}
        <div ref={input} tabIndex={0} role="group" aria-label={t("タイピング入力エリア")} data-testid="assessment-input" className="typing-card" onClick={() => input.current?.focus()} onPaste={event => event.preventDefault()} onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          const result = run.key(event.nativeEvent);
          if (result) { event.preventDefault(); audio.current?.effect(result === "correct" ? "reel" : "miss"); render(n => n + 1); }
        }}>
          <h2 data-testid="assessment-question" lang={run.engine.question.inputType === "romaji" ? "ja" : "en"}>{run.engine.question.display}</h2>
          <QuestionMeaning question={run.engine.question} />
          <p className="romaji"><span className="typed">{run.engine.typed.replaceAll(" ", "␣")}</span><span className="next-char" data-testid="assessment-next-key">{run.engine.remaining[0] === " " ? "␣" : run.engine.remaining[0]}</span><span>{run.engine.remaining.slice(1).replaceAll(" ", "␣")}</span></p>
          <p className="typing-tip">{t("入力できないときは、この枠をクリック。日本語入力（IME）はOFFにしよう。")}</p>
        </div>
        {profile.settings.showKeyboardGuide && <KeyboardGuide nextKeys={run.engine.nextKeys} primary={run.engine.remaining[0] ?? ""} layout={profile.settings.keyboardLayout} />}
    </section>
    <button className="text-button" onClick={abort}>{t("中断して戻る（記録しない）")}</button>
    {run.paused && <Modal title={t("測定を一時停止しています")}>
      {sceneIssue && <p role="status">{t("3D表示を利用できないため、軽量の2D表示に切り替えました。")}</p>}
      <p>{t("残り時間は止まっています。準備ができたら再開しよう。")}</p><div className="stack"><button className="button primary" onClick={() => { run.resume(); audio.current?.start(); input.current?.focus(); render(n => n + 1); }}>{t("つづける")}</button><button className="button secondary" onClick={abort}>{t("中断して戻る（記録しない）")}</button></div></Modal>}
  </main>;
}
