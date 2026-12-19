import {isPixelSpot} from "../../rendering/pixel2d/animation";
import { useI18n } from "../../i18n/context";
import { useEffect, useRef, useState } from "react";
import { FishingGame } from "./game";
import type { GameOptions, PlayerProfile, PlaySession } from "../../types";
import { combineKeys } from "../statistics/aggregate";
import { ImmersiveScene } from "../../rendering/immersive/ImmersiveScene";
import { RenderingSettings } from "../settings/RenderingSettings";
import type { Quality } from "../../rendering/immersive/QualityManager";
import divingArt from "../../data/pixelDiving.json";
import { FishImage } from "../encyclopedia/Encyclopedia";
import { fishById } from "./catch";
import { KeyboardGuide } from "../typing/KeyboardGuide";
import { QuestionMeaning } from "../typing/QuestionMeaning";
import { GameAudio } from "../../audio/audio";
import { Modal } from "../../components/Modal";
import { Icon } from "../../components/Icon";
import { metrics } from "./score";
import config from "../../data/settings.json";
export function GameView({
  options,
  profile,
  onFinish,
  onAbort,
}: {
  options: GameOptions;
  profile: PlayerProfile;
  onFinish: (s: PlaySession) => void;
  onAbort: () => void;
}) {
  const { t, spots } = useI18n();

  const [game] = useState(
    () => new FishingGame(options, combineKeys(profile.sessions)),
  );
  const [, render] = useState(0);
  const [quality,setQuality]=useState<Quality>(profile.settings.renderQuality ?? "auto"),[reduced,setReduced]=useState(profile.settings.reducedMotion ?? false),[mediaReduced,setMediaReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),[sceneReady,setSceneReady]=useState(false),[manualPause,setManualPause]=useState(false),[sceneIssue,setSceneIssue]=useState(false),[retry,setRetry]=useState(0);
  const [startCue,setStartCue]=useState(false);
  const startCueTimer=useRef<number | undefined>(undefined);
  const interrupted=useRef(false);
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>{sceneFault();setSceneReady(false);setMediaReduced(media.matches);};media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[]);
  const startReady=()=>{setSceneReady(true);if(!interrupted.current && game.phase==='idle'){game.start();if(document.hidden || !document.hasFocus()){interrupted.current=true;game.deactivate();setManualPause(true);}else{audio.current?.start();audio.current?.effect(options.spotId==='diving'?'splash':'cast');}render(n=>n+1);}};
  const sceneFault=()=>{interrupted.current=true;game.deactivate();audio.current?.stop();setSceneIssue(true);render(n=>n+1);};
  const input = useRef<HTMLDivElement>(null),
    audio = useRef<GameAudio | null>(null),
    finished = useRef(false);
  const lastPhase = useRef(game.phase);
  useEffect(() => {
    const sound = new GameAudio();
    sound.configure(profile.settings, options.spotId);
    audio.current = sound;

    let frame = 0,
      last = 0;
    const draw = (now: number) => {
      game.advance();
      if (game.phase === "playing" && (document.hidden || !document.hasFocus()))
        game.pause();
      if (game.phase !== lastPhase.current) {
        if (game.phase === "waitingForBite") sound.effect("splash");
        if (game.phase === "ready" || game.phase === "playing") {
          input.current?.focus();
        }
        if (game.phase === "landing") sound.effect("landing");
        lastPhase.current = game.phase;
      }
      if (now - last >= 80) {
        render((n) => n + 1);
        last = now;
      }
      if (game.phase === "result" && !finished.current) {
        finished.current = true;
        sound.stop();
        onFinish(game.session!);
      } else frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const pause = () => {
      if(["idle","casting","waitingForBite","ready"].includes(game.phase)){interrupted.current=true;setManualPause(true);}
      game.deactivate();
      sound.stop();
      render((n) => n + 1);
    };
    const activate = () => {
      if (interrupted.current) return;
      game.activate();
      if (game.phase !== "playing" && !game.paused) sound.start();
    };
    const visibility = () => {
      if (document.hidden) pause();
      else activate();
    };
    window.addEventListener("blur", pause);
    window.addEventListener("focus", activate);
    document.addEventListener("visibilitychange", visibility);
    if (document.hidden || !document.hasFocus()) pause();
    return () => {
      window.clearTimeout(startCueTimer.current);
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", pause);
      window.removeEventListener("focus", activate);
      document.removeEventListener("visibilitychange", visibility);
      sound.dispose();
    };
    // A run and its settings are immutable while GameView is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);
  const m = metrics(game.score, options.durationSeconds),
    playing = game.phase === "playing";
  const labels = {
    idle: t("出発しよう"),
    casting: t(options.spotId==="diving" ? "モリをかまえて、海の中へ！" : "竿をふって、海へ！"),
    waitingForBite: t(options.spotId==="diving" ? "岩かげを探そう" : "おっ、食いついた！"),
    ready: t("最初の文字を打つとスタートします。"),
    playing: t(options.spotId==="diving" ? "言葉を打って、生き物を探そう" : "正しく打って、リールを巻こう"),
    landing: t(options.spotId==="diving" ? "モリで捕まえた！" : "何が釣れたかな？"),
    result: t(options.spotId === "diving" ? "モリで捕まえた！" : "釣れた！"),
  };
  const pause = () => {
    interrupted.current=true;setManualPause(true);
    game.deactivate();
    audio.current?.stop();
    render((n) => n + 1);
  };
  return (
    <main className={`game-main immersive-game ${options.spotId==='diving'?'diving-game':''} ${isPixelSpot(options.spotId)?"pixel-game":""}`} id="main" data-reduced-motion={reduced || mediaReduced}>
      <div className="game-bar">
        <div>
          <span className="eyebrow">{options.spotId === "diving" ? "FREEDIVING" : "FISHING NOW"}</span>
          <h1>{spots.find((s) => s.id === options.spotId)?.name}</h1>
        </div>
        <div className="game-bar-stats">
          <span>
            <Icon name="clock" />
            <strong data-testid="remaining-time">
              {Math.ceil(game.clock.remaining / 1000)}
            </strong>
            <small>{t("秒")}</small>
          </span>
          <span className="top-points"><strong>{game.score.points}</strong><small>{t("点")}</small></span>
          <span className="top-accuracy"><strong>{m.accuracy.toFixed(1)}%</strong><small>{t("正解率")}</small></span>
          <span>
            <strong key={game.score.combo} className="question-combo">{game.score.combo}</strong>
            <small>{t("問題コンボ")}</small>
          </span>
          <button
            className="button secondary"
            disabled={game.phase === "idle" || game.phase === "landing" || game.phase === "result" || game.paused || manualPause}
            onClick={pause}
          >
            <Icon name="pause" />
            {t("一時停止")}
          </button>
        </div>
      </div>
      <div className="game-sea">
        <ImmersiveScene spot={options.spotId} quality={quality} reducedMotion={reduced || mediaReduced} retry={retry}
          read={()=>({phase:game.phase,points:game.score.points,correct:game.score.correct,incorrect:game.score.incorrect,combo:game.score.combo,reel:game.reel,completedQuestions:game.completedQuestions,previewFishId:game.previewCatch?.fishId,catchFishId:game.session?.catch.fishId,paused:game.paused || interrupted.current || document.hidden})}
          onReady={startReady} onFault={sceneFault}/>
        <div className="world-vignette" aria-hidden="true"/>
        <div className="sea-status">
          {labels[game.phase]}
        </div>
        {!manualPause && !game.paused && !interrupted.current && (game.phase === 'ready' || playing && startCue) && <div className={`start-signal ${game.phase === 'ready' ? 'is-ready' : 'is-started'}`} role="status" aria-live="polite" aria-atomic="true" data-testid="start-signal" data-state={game.phase === 'ready' ? 'ready' : 'started'}>
          <span className="start-signal-flag" aria-hidden="true">⚑</span>
          <strong>{t(game.phase === 'ready' ? '準備OK' : 'スタート！')}</strong>
          {game.phase === 'ready' && <span>{t('最初の文字を打つとはじまります')}</span>}
        </div>}
        {options.spotId==='diving' && playing && game.glimpse && <div key={game.completedQuestions} className="diving-glimpse diving-sprite-glimpse" style={{animationDuration:`${config.feedback.glimpseMs}ms`}} data-testid="diving-glimpse" data-fish-id={game.glimpse.fishId} aria-label={t("岩かげに生き物を発見！")}><span>{t("岩かげに生き物を発見！")}</span></div>}
        {playing && game.comboBadge > 0 && (
          <div className="combo-badge">
            {game.comboBadge} COMBO! <small>{t("ボーナス +5")}</small>
          </div>
        )}
      </div>
      {game.phase === "landing" && game.session?.perfectBonusApplied && <div className="landing-perfect" role="status">{t("パーフェクト！ すごい！")}</div>}
      {game.phase === "landing" && <button className="button landing-skip" onClick={()=>{game.skipLanding();render(n=>n+1);}}>{t("釣果を見る")}</button>}
      {game.phase === "landing" && game.session && <div className={`catch-reveal ${options.spotId==='diving'?'diving-catch-reveal':''}`} style={{animationDelay:options.spotId==='diving'?`${divingArt.timing.revealDelayMs}ms`:undefined,animationDuration:`${config.animationMs.landingLift}ms`}} data-testid="catch-reveal" data-fish-id={game.session.catch.fishId}><FishImage fish={fishById.get(game.session.catch.fishId)!} pixel showCredit={false}/></div>}
      <div className="immersive-input-stack">
      <div className="immersive-controls">
      <div className="live-stats">
        <span>
          <strong>{game.score.points}</strong> {t(options.spotId==="diving" ? "探索ポイント" : "巻き取りポイント")}
        </span>
        <span>
          {t("正解")} <b>{game.score.correct}</b>
        </span>
        <span>
          {t("誤入力")} <b>{game.score.incorrect}</b>
        </span>
        <span>
          {t("正解率")} <b>{m.accuracy.toFixed(1)}%</b>
        </span>
        <div
          className="reel-meter"
          role="meter"
          aria-label={t(options.spotId==="diving" ? "探索の進み具合" : "巻き取りの演出")}
          aria-valuenow={Math.min(game.score.points, 170)}
          aria-valuemin={0}
          aria-valuemax={170}
        >
          <i
            style={{
              width: `${Math.min((game.score.points / 170) * 100, 100)}%`,
            }}
          />
        </div>
      </div>
      <div
        ref={input}
        tabIndex={0}
        role="group"
        aria-label={t("タイピング入力エリア")}
        data-testid="typing-area"
        className={`typing-card ${game.engine.question.display.length > 36 ? "long-question" : ""} ${!game.lastCorrect ? "typing-miss" : ""}`}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          const previousQuestions = game.completedQuestions;
          const beginning = game.phase !== "playing";
          const previousCombo = game.score.combo;
          const result = game.key(e.nativeEvent);
          if (result) {
            const bonus = game.score.combo > previousCombo && game.score.combo > 0 && game.score.combo % 10 === 0;
            e.preventDefault();
            if (beginning) {
              audio.current?.effect('start');
              setStartCue(true);
              window.clearTimeout(startCueTimer.current);
              startCueTimer.current=window.setTimeout(() => setStartCue(false), 1200);
            }
            audio.current?.effect(result === 'correct' ? 'reel' : 'miss');
            if (bonus) audio.current?.effect('combo');
            if(options.spotId==='diving' && game.completedQuestions>previousQuestions && !bonus) audio.current?.effect('splash');
            render((n) => n + 1);
          }
        }}
        onPaste={(e) => e.preventDefault()}
        onClick={() => input.current?.focus()}
      >
        <div className="typing-label">
          <span>
            {options.levelId} ·{" "}
            {options.mode === "normal" ? t("通常練習") : t("苦手克服")}
          </span>
          <span>
            {!playing
              ? game.phase === "ready" ? t("最初の文字を打つとスタートします。") : t("もうすぐスタート")
              : game.lastCorrect
                ? t(options.spotId === "diving" ? "✓ 正しいキーで探そう" : "✓ 正しいキーで巻こう")
                : t("× その場所のまま、もういちど")}
          </span>
        </div>
        <h2
          data-testid="question"
          lang={
            game.engine.question.levelId.startsWith("JP") &&
            game.engine.question.inputType === "romaji"
              ? "ja"
              : "en"
          }
        >
          {game.engine.question.display}
        </h2>
        <QuestionMeaning question={game.engine.question} />
        <p
          className="romaji"
          aria-label={t("入力済み {v0}、残り {v1}", {
            v0: game.engine.typed,
            v1: game.engine.remaining,
          })}
        >
          <span className="typed">
            {game.engine.typed.replaceAll(" ", "␣")}
          </span>
          <span className="next-char" data-testid="next-key">
            {game.engine.remaining[0] === " " ? "␣" : game.engine.remaining[0]}
          </span>
          <span className="untyped" data-testid="remaining-keys">
            {game.engine.remaining.slice(1).replaceAll(" ", "␣")}
          </span>
        </p>
        <p className="typing-tip">
          {playing || game.phase === "ready"
            ? t(
                "入力できないときは、この枠をクリック。日本語入力（IME）はOFFにしよう。",
              )
            : t(
                "物理キーボードを使います。日本語入力（IME）をOFFにして待とう。",
              )}
        </p>
      </div>
      </div>
      {profile.settings.showKeyboardGuide && (
        <div className="immersive-keyboard"><KeyboardGuide
          nextKeys={game.engine.nextKeys}
          primary={game.engine.remaining[0] ?? ""}
          layout={profile.settings.keyboardLayout}
        /></div>
      )}
      </div>
      {(game.paused || sceneIssue || manualPause) && (
        <Modal title={t("ひと休みしよう")}>
          {sceneIssue && <p role="status">{t("描画を中断しました。表示の準備ができたら、つづけるを選んでください。")}</p>}
          <RenderingSettings quality={quality} reducedMotion={reduced} onQuality={q=>{setSceneReady(false);setQuality(q);}} onReduced={v=>{if((v || mediaReduced)!==(reduced || mediaReduced))setSceneReady(false);setReduced(v);}}/>
          <p>{t("残り時間は止まっています。準備ができたら再開しよう。")}</p>
          <button className="text-button" disabled={!sceneReady} onClick={()=>{setSceneReady(false);setRetry(n=>n+1);}}>{t(isPixelSpot(options.spotId)?"2D表示を再試行":"3D表示を再試行")}</button>
          <div className="stack">
            <button
              className="button primary"
              disabled={!sceneReady}
              onClick={() => {
                interrupted.current=false;setSceneIssue(false);setManualPause(false);game.activate();
                if(game.phase==='idle'){game.start();audio.current?.effect(options.spotId==='diving'?'splash':'cast');}
                game.resume();
                audio.current?.start();
                requestAnimationFrame(() => input.current?.focus());
                render((n) => n + 1);
              }}
            >
              {t("つづける")}
            </button>
            <button
              className="button secondary"
              onClick={() => {
                if (game.phase!=="playing" || game.abort()) onAbort();
              }}
            >
              {t("中断して戻る（記録しない）")}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
