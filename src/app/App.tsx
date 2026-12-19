import { isPerfect } from "../features/fishing/perfect";
import { RarityBadge } from "../features/encyclopedia/RarityBadge";
import { createI18n } from "../i18n/core";
import { LanguagePicker } from "../i18n/LanguagePicker";
import { I18nContext, useI18n } from "../i18n/context";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  GameOptions,
  Language,
  PlayerProfile,
  PlaySession,
  SaveData,
  SpotId,
  LevelId,
  Duration,
  Mode,
  PracticeMode,
  AdaptiveAssessmentRecord,
} from "../types";
import config from "../data/settings.json";
import { RenderingSettings } from "../features/settings/RenderingSettings";
import { AssessmentView } from "../features/assessment/AssessmentView";
import { AssessmentResult } from "../features/assessment/AssessmentResult";
import { assessmentConfig, defaultPracticeLevel, recordAssessment } from "../features/assessment/assessment";
import {
  LocalRepository,
  STORAGE_KEY,
  emptySave,
  newProfile,
  StorageError,
} from "../storage/repository";
import {
  aggregate,
  collection,
  recordSession,
  unlockedSpots,
} from "../features/statistics/aggregate";
import { Encyclopedia, FishImage } from "../features/encyclopedia/Encyclopedia";
import { Statistics } from "../features/statistics/Statistics";
import { GameView } from "../features/fishing/GameView";
import { fishById, spotSpecies } from "../features/fishing/catch";
import pixelConfig from "../data/pixel2d.json";
import { Modal } from "../components/Modal";
import { Icon } from "../components/Icon";
import { Credits } from "../features/credits/Credits";
import { assetCounts } from "../features/credits/assets";
import { ArtworkSourceDialog } from "../features/credits/ArtworkDialogs";
type Screen =
  | "profiles"
  | "home"
  | "setup"
  | "assessment"
  | "assessmentResult"
  | "game"
  | "result"
  | "encyclopedia"
  | "statistics"
  | "settings"
  | "credits";
const repo = new LocalRepository({
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
});
function readInitial() {
  try {
    return { data: repo.load(), error: "" };
  } catch (e) {
    return {
      data: emptySave(),
      error: e instanceof Error ? e.message : "保存データを読み込めません。",
    };
  }
}
export function App() {
  const [initial] = useState(readInitial),
    [data, setData] = useState(initial.data),
    [screen, setScreen] = useState<Screen>(
      initial.data.activeProfileId ? "home" : "profiles",
    );
  const [error, setError] = useState(initial.error),
    [blocked, setBlocked] = useState(!!initial.error),
    [unsaved, setUnsaved] = useState(false),
    [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<PlayerProfile | "new" | null>(null),
    [confirm, setConfirm] = useState<{
      title: string;
      text: string;
      action: () => void;
    } | null>(null);
  const [options, setOptions] = useState<GameOptions>({
    spotId: "pier",
    levelId: defaultPracticeLevel(initial.data.profiles.find(p => p.id === initial.data.activeProfileId)),
    durationSeconds: config.defaultDuration as Duration,
    mode: "normal",
  });
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("normal");
  const [assessmentDuration, setAssessmentDuration] = useState<Duration>(assessmentConfig.defaultDurationSeconds as Duration);
  const [assessmentTrack, setAssessmentTrack] = useState<Language>("ja");
  const [assessmentResult, setAssessmentResult] = useState<AdaptiveAssessmentRecord | null>(null);
  const [result, setResult] = useState<{
    session: PlaySession;
    isNew: boolean;
    best: boolean;
    unlocks: string[];
  } | null>(null);
  const dataRef = useRef(data),
    persistedRef = useRef(data),
    pendingWrites = useRef(0),
    blockedRef = useRef(blocked),
    writeQueue = useRef(Promise.resolve());
  dataRef.current = data;
  blockedRef.current = blocked;
  const profile = data.profiles.find((p) => p.id === data.activeProfileId);
  const activeRun = screen === "game" || screen === "assessment";
  const [temporaryLanguage, setTemporaryLanguage] = useState<Language | null>(
    null,
  );
  const language =
    temporaryLanguage ?? profile?.settings.language ?? data.language;
  const i18n = useMemo(() => createI18n(language), [language]);
  const { t } = i18n;
  useEffect(() => {
    document.documentElement.lang = language;
    document.title =
      language === "en"
        ? "Sashimi | Learn to type by the sea"
        : "さなかずかん | タイピングで海へ";
  }, [language]);
  function changeLanguage(nextLanguage: Language) {
    setTemporaryLanguage(nextLanguage);
    if (blocked || unsaved) return;
    void update((d) => ({
      ...d,
      language: nextLanguage,
      profiles: d.profiles.map((p) =>
        p.id === d.activeProfileId
          ? { ...p, settings: { ...p.settings, language: nextLanguage } }
          : p,
      ),
    })).then(() => {
      if (
        dataRef.current.language === nextLanguage &&
        (!dataRef.current.activeProfileId ||
          dataRef.current.profiles.find(
            (p) => p.id === dataRef.current.activeProfileId,
          )?.settings.language === nextLanguage)
      )
        setTemporaryLanguage(null);
    });
  }
  const navigate = (s: Screen, level?: LevelId) => {
    if (s === "setup") {
      const current = dataRef.current.profiles.find(p => p.id === dataRef.current.activeProfileId);
      setOptions(previous => ({ ...previous, levelId: level ?? defaultPracticeLevel(current), spotId: current?.unlockedSpotIds.includes(previous.spotId) ? previous.spotId : "pier" }));
    }
    setScreen(s);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    if (!activeRun) {
      const heading = document.querySelector<HTMLElement>("main h1");
      heading?.setAttribute("tabindex", "-1");
      heading?.focus({ preventScroll: true });
    }
  }, [screen]);
  useEffect(() => {
    const conflict = (e: StorageEvent) => {
      if (
        (e.key === STORAGE_KEY || e.key === null) &&
        e.newValue !== JSON.stringify(dataRef.current)
      ) {
        setBlocked(true);
        blockedRef.current = true;
        setError(
          "別のタブで記録が変更されました。上書きを防ぐため保存を止めました。このタブの未保存記録は再読み込みで失われます。",
        );
      }
    };
    window.addEventListener("storage", conflict);
    return () => window.removeEventListener("storage", conflict);
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (unsaved || activeRun) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, activeRun]);
  function update(
    change: (previous: SaveData) => SaveData,
    keepOnFailure = false,
  ): Promise<boolean> {
    let succeeded = false;
    const next = change(dataRef.current);
    dataRef.current = next;
    setData(next);
    pendingWrites.current++;
    setBusy(true);
    const operation = writeQueue.current
      .then(async () => {
        const previous = persistedRef.current;
        try {
          if (blockedRef.current) throw new StorageError("conflict");
          const saved = await repo.save(next, previous.revision);
          succeeded = true;
          persistedRef.current = saved;
          dataRef.current = saved;
          setData(saved);
          setError("");
          setUnsaved(false);
        } catch (e) {
          if (keepOnFailure) {
            dataRef.current = next;
            setData(next);
            setUnsaved(true);
          } else {
            dataRef.current = previous;
            setData(previous);
          }
          setError(e instanceof Error ? e.message : "保存できませんでした。");
          if (e instanceof StorageError && e.code === "conflict") {
            blockedRef.current = true;
            setBlocked(true);
          }
        }
      })
      .finally(() => {
        pendingWrites.current--;
        setBusy(pendingWrites.current > 0);
      });
    writeQueue.current = operation;
    return operation.then(() => succeeded);
  }
  function changeProfile(id: string) {
    void update((d) => ({ ...d, activeProfileId: id })).then(() => {
      setTemporaryLanguage(null);
      navigate("home");
    });
  }
  function finish(session: PlaySession) {
    const before = dataRef.current.profiles.find(
      (p) => p.id === dataRef.current.activeProfileId,
    )!;
    const next = recordSession(before, session),
      previousBest =
        aggregate(before.sessions).best[session.levelId]?.normalizedScore ?? -1;
    setResult({
      session,
      isNew: !collection(before.sessions)[session.catch.fishId],
      best: session.normalizedScore > previousBest,
      unlocks: next.unlockedSpotIds.filter(
        (s) => !before.unlockedSpotIds.includes(s),
      ),
    });
    void update(
      (d) => ({
        ...d,
        profiles: d.profiles.map((p) =>
          p.id === before.id ? recordSession(p, session) : p,
        ),
      }),
      true,
    );
    navigate("result");
  }
  function finishAssessment(record: AdaptiveAssessmentRecord) {
    const ownerId = dataRef.current.activeProfileId;
    setAssessmentResult(record);
    void update(d => ({ ...d, profiles: d.profiles.map(p => p.id === ownerId ? recordAssessment(p, record) : p) }), true);
    navigate("assessmentResult");
  }
  function practiceAt(level: LevelId) {
    setOptions(previous => ({ ...previous, levelId: level, mode: "normal" }));
    setPracticeMode("normal");
    navigate("setup", level);
  }
  async function startGame() {
    if (!profile || blocked || unsaved || busy || pendingWrites.current) return;
    if (practiceMode === "assessment") { setAssessmentResult(null); navigate("assessment"); return; }
    if (!unlockedSpots(profile).includes(options.spotId)) return;
    const owner = profile.id;
    const saved = await update(d => ({ ...d, profiles: d.profiles.map(p => p.id === owner ? { ...p, lastLevelId: options.levelId } : p) }));
    if (!saved || blockedRef.current || persistedRef.current.activeProfileId !== owner || persistedRef.current.profiles.find(p => p.id === owner)?.lastLevelId !== options.levelId) return;
    navigate("game");
  }
  const locked = blocked || unsaved;
  return (
    <I18nContext.Provider value={i18n}>
      {
        <>
          <a className="skip-link" href="#main">
            {t("本文へスキップ")}
          </a>
          <header className="site-header">
            <button
              className="wordmark"
              onClick={() =>
                !activeRun && navigate(profile ? "home" : "profiles")
              }
              disabled={activeRun}
              aria-label={t("さなかずかん ホーム")}
            >
              <span className="brand-icon">
                <img src={`${import.meta.env.BASE_URL}assets/icons/fishing.png`} alt="" width="48" height="48" />
              </span>
              <span>
                <b>{t(config.appName)}</b>
                <small>{t("タイピングで、海へ出よう。")}</small>
              </span>
            </button>
            <nav aria-label={t("メインメニュー")}>
              {(
                [
                  ["home", "home", t("ホーム")],
                  ["encyclopedia", "book", t("魚図鑑")],
                  ["statistics", "chart", t("成長記録")],
                  ["settings", "settings", t("設定")],
                ] as const
              ).map(([id, icon, label]) => (
                <button
                  key={id}
                  disabled={!profile || activeRun}
                  aria-current={screen === id ? "page" : undefined}
                  className={screen === id ? "nav-active" : ""}
                  onClick={() => navigate(id)}
                >
                  <Icon name={icon} size={20} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
            <LanguagePicker
              onChange={changeLanguage}
              disabled={activeRun || busy}
            />
            <button
              className="profile-switch"
              disabled={activeRun || locked || busy}
              onClick={() => navigate("profiles")}
            >
              <span className="avatar small">
                <Icon name={profile?.iconId ?? "sailboat"} size={23} />
              </span>
              <span>{profile?.name ?? t("船長をえらぶ")}</span>
              <span className="chevron">⌄</span>
            </button>
          </header>
          {error && (
            <div className="save-error" role="alert">
              <strong>{t("保存のお知らせ")}</strong>
              <p>{t(error)}</p>
              {unsaved && !blocked && (
                <button
                  className="button secondary"
                  onClick={() => void update((d) => d, true)}
                >
                  {t("保存を再試行")}
                </button>
              )}
              <button
                className="text-button"
                onClick={() =>
                  setConfirm({
                    title: t("再読み込みしますか？"),
                    text: t(
                      "このタブの保存できていない結果は失われます。保存済みの記録を読み直します。",
                    ),
                    action: () => window.location.reload(),
                  })
                }
              >
                {t("保存済みの記録を読み直す")}
              </button>
            </div>
          )}
          {screen === "profiles" && (
            <main id="main" className="page profiles-page">
              <Hero
                onStart={() => setEditor("new")}
                label={t("はじめての海へ")}
                button={t("船長をつくる")}
                disabled={
                  locked || busy || data.profiles.length >= config.maxProfiles
                }
              />
              <div className="section-heading">
                <div>
                  <span className="eyebrow">CHOOSE YOUR CAPTAIN</span>
                  <h1>{t("あなたの船長をえらぼう")}</h1>
                </div>
                <span>{t("記録はこのブラウザの中だけに。")}</span>
              </div>
              <div className="profile-grid">
                {data.profiles.map((p) => (
                  <div className="profile-card" key={p.id}>
                    <button
                      className="profile-select"
                      disabled={locked || busy}
                      onClick={() => changeProfile(p.id)}
                    >
                      <span className="avatar">
                        <Icon name={p.iconId} size={36} />
                      </span>
                      <strong>{p.name}</strong>
                      <span>
                        {t("{v0}回の冒険 · 図鑑 {v1}/{v2}", {
                          v0: p.sessions.length,
                          v1: Object.keys(collection(p.sessions)).length,
                          v2: assetCounts.species,
                        })}
                      </span>
                      {p.id === data.activeProfileId && (
                        <small>{t("いまの船長")}</small>
                      )}
                    </button>
                    <button
                      className="text-button"
                      disabled={locked || busy}
                      onClick={() => setEditor(p)}
                    >
                      {t("名前・アイコンを編集")}
                    </button>
                  </div>
                ))}
                <button
                  className="new-profile-card"
                  disabled={
                    locked || busy || data.profiles.length >= config.maxProfiles
                  }
                  onClick={() => setEditor("new")}
                >
                  <span>＋</span>
                  <strong>{t("新しい船長")}</strong>
                  <small>{t("ニックネームで はじめよう")}</small>
                </button>
              </div>
              <p className="privacy-note">
                <Icon name="lock" size={17} />{" "}
                {t(
                  "ログインなし。広告なし。名前やプレイ記録を外部に送りません。家族の記録は船長ごとに分かれます。",
                )}
              </p>
            </main>
          )}
          {screen === "home" && profile && (
            <main id="main" className="page">
              <div className="welcome-line">
                <span>
                  <Icon name="sun" size={18} />{" "}
                  {t("こんにちは、{name}船長。", { name: profile.name })}
                </span>
                <span>{t("きょうも、自分のペースで。")}</span>
              </div>
              <Hero
                onStart={() => navigate("setup")}
                label={t("ことばを巻いて、まだ見ぬ一匹に。")}
                button={t("釣りにでかける")}
                disabled={locked}
                onCollection={() => navigate("encyclopedia")}
                onRecords={() => navigate("statistics")}
              />
              <div className="home-stats">
                {[
                  [
                    "fish",
                    t("これまでの釣果"),
                    profile.sessions.length,
                    t("匹"),
                  ],
                  [
                    "book",
                    t("出会った生き物"),
                    Object.keys(collection(profile.sessions)).length,
                    t("/ {v0}種", { v0: assetCounts.species }),
                  ],
                  [
                    "chart",
                    t("最高のコンボ（問題）"),
                    aggregate(profile.sessions).maxCombo,
                    t("回"),
                  ],
                  [
                    "clock",
                    t("海で練習した時間"),
                    Math.floor(aggregate(profile.sessions).seconds / 60),
                    t("分"),
                  ],
                ].map(([icon, label, value, unit]) => (
                  <div key={label} className="home-stat">
                    <Icon name={String(icon)} size={26} />
                    <div>
                      <span>{label}</span>
                      <strong>
                        {value}
                        <small>{unit}</small>
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
              <div className="section-heading">
                <div>
                  <span className="eyebrow">A LITTLE MORE TO DISCOVER</span>
                  <h2>{t("海には、まだまだ知らないこと。")}</h2>
                </div>
                <span className="local-tag">
                  <Icon name="lock" size={14} /> {t("この端末だけに保存")}
                </span>
              </div>
              <div className="discovery-grid">
                <button
                  className="discovery-card collection-card"
                  onClick={() => navigate("encyclopedia")}
                >
                  <div>
                    <span className="eyebrow">COLLECTION</span>
                    <h3>{t("あなただけの海の図鑑")}</h3>
                    <p>
                      {t("{v0}種の生き物との出会いを", { v0: assetCounts.species })}
                      <br />
                      {t("一冊の思い出に。")}
                    </p>
                    <span className="card-link">{t("図鑑をひらく")}</span>
                  </div>
                  <img
                    src={`${import.meta.env.BASE_URL}assets/fish/fish-placeholder.svg`}
                    alt=""
                  />
                </button>
                <button
                  className="discovery-card growth-card"
                  onClick={() => navigate("statistics")}
                >
                  <span className="eyebrow">YOUR PROGRESS</span>
                  <h3>{t("小さな一歩が、大きな成長。")}</h3>
                  <p>
                    {t("速さも、正確さも。")}
                    <br />
                    {t("きのうの自分から、一歩ずつ。")}
                  </p>
                  <span className="card-link">{t("成長をみる")}</span>
                  <svg viewBox="0 0 200 90" aria-hidden="true">
                    <path
                      d="M0 80 40 65 75 69 110 35 150 43 190 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      d="M0 80 40 65 75 69 110 35 150 43 190 10V90H0"
                      opacity=".08"
                      fill="currentColor"
                    />
                  </svg>
                </button>
              </div>
              <div className="home-tip">
                <Icon name="anchor" size={20} />
                <p>
                  <strong>{t("じょうずになるコツ")}</strong>{" "}
                  {t(
                    "速さよりも、まずは正確に。10回つづけて正解すると、ボーナスがもらえるよ。",
                  )}
                </p>
              </div>
            </main>
          )}
          {screen === "setup" && profile && (
            <Setup
              profile={profile}
              options={practiceMode === "assessment" ? { ...options, durationSeconds: assessmentDuration } : options}
              setOptions={next => { if (practiceMode === "assessment") setAssessmentDuration(next.durationSeconds); else setOptions(next); }}
              practiceMode={practiceMode}
              onModeChange={mode => { setPracticeMode(mode); if (mode !== "assessment") setOptions(previous => ({ ...previous, mode })); }}
              assessmentTrack={assessmentTrack}
              onTrackChange={setAssessmentTrack}
              onStart={startGame}
              disabled={locked || busy}
            />
          )}
          {screen === "assessment" && profile && <AssessmentView duration={assessmentDuration} track={assessmentTrack} profile={profile} onFinish={finishAssessment} onAbort={() => navigate("setup")} />}
          {screen === "assessmentResult" && assessmentResult && profile && <AssessmentResult result={assessmentResult} saving={busy} unsaved={unsaved} disabled={locked || busy} onPractice={practiceAt} onRetry={() => { setAssessmentResult(null); navigate("assessment"); }} onSetup={() => navigate("setup")} />}
          {screen === "game" && profile && (
            <GameView
              options={options}
              profile={profile}
              onFinish={finish}
              onAbort={() => navigate("setup")}
            />
          )}
          {screen === "result" && result && profile && (
            <Result
              result={result}
              saving={busy}
              unsaved={unsaved}
              onRetry={startGame}
              onSetup={() => navigate("setup")}
              onBook={() => navigate("encyclopedia")}
              disabled={locked || busy}
            />
          )}
          {screen === "encyclopedia" && profile && (
            <Encyclopedia profile={profile} />
          )}
          {screen === "statistics" && profile && <Statistics profile={profile} onPractice={practiceAt} />}
          {screen === "credits" && <Credits />}
          {screen === "settings" && profile && (
            <main id="main" className="page settings-page">
              <div className="page-heading">
                <div>
                  <span className="eyebrow">MAKE YOURSELF COMFORTABLE</span>
                  <h1>{t("設定")}</h1>
                  <p>{t("{v0}船長の設定です。", { v0: profile.name })}</p>
                </div>
                <Icon name="settings" size={42} />
              </div>
              <section className="panel">
                <h2>{t("表示言語")}</h2>
                <LanguagePicker onChange={changeLanguage} disabled={busy} />
                <p className="small-note">
                  {t("表示言語は練習問題の言語とは別に選べます。")}
                </p>
              </section>
              <section className="panel"><h2>{t("海の描画")}</h2><RenderingSettings quality={profile.settings.renderQuality ?? "auto"} reducedMotion={profile.settings.reducedMotion ?? false} disabled={locked || busy}
                onQuality={renderQuality => { void update(d => ({ ...d, profiles: d.profiles.map(p => p.id === profile.id ? { ...p, settings: { ...p.settings, renderQuality } } : p) })); }}
                onReduced={reducedMotion => { void update(d => ({ ...d, profiles: d.profiles.map(p => p.id === profile.id ? { ...p, settings: { ...p.settings, reducedMotion } } : p) })); }} /></section>
              <section className="panel">
                <h2>{t("キーボードガイド")}</h2>
                <label className="toggle-row">
                  <span>{t("画面にキーボードを表示")}</span>
                  <input
                    type="checkbox"
                    checked={profile.settings.showKeyboardGuide}
                    disabled={locked || busy}
                    onChange={(e) => {
                      const value = e.target.checked;
                      void update((d) => ({
                        ...d,
                        profiles: d.profiles.map((p) =>
                          p.id === profile.id
                            ? {
                                ...p,
                                settings: {
                                  ...p.settings,
                                  showKeyboardGuide: value,
                                },
                              }
                            : p,
                        ),
                      }));
                    }}
                  />
                </label>
                <label className="setting-select">
                  {t("キーボード配列")}
                  <select
                    value={profile.settings.keyboardLayout}
                    disabled={locked || busy}
                    onChange={(e) => {
                      const value = e.target.value as "JIS" | "US";
                      void update((d) => ({
                        ...d,
                        profiles: d.profiles.map((p) =>
                          p.id === profile.id
                            ? {
                                ...p,
                                settings: {
                                  ...p.settings,
                                  keyboardLayout: value,
                                },
                              }
                            : p,
                        ),
                      }));
                    }}
                  >
                    <option>JIS</option>
                    <option>US</option>
                  </select>
                </label>
                <p className="small-note">
                  {t(
                    "お使いのキーボードに合わせて、JIS / USのキー表示を切り替えられます。",
                  )}
                </p>
              </section>
              <section className="panel">
                <h2>{t("海の音")}</h2>
                <p>
                  {t(
                    "波と風の環境音、タイピングの効果音を別々に調整できます。BGMはありません。",
                  )}
                </p>
                {(["ambient", "effects"] as const).map((kind) => (
                  <div className="volume-setting" key={kind}>
                    <label htmlFor={`${kind}-volume`}>
                      {kind === "ambient" ? t("環境音（波・風）") : t("効果音")}{" "}
                      <strong>
                        {Math.round(profile.settings[`${kind}Volume`] * 100)}%
                      </strong>
                    </label>
                    <input
                      id={`${kind}-volume`}
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      disabled={locked || busy}
                      value={profile.settings[`${kind}Volume`]}
                      onChange={(e) => {
                        const value = Number(e.target.value);
                        void update((d) => ({
                          ...d,
                          profiles: d.profiles.map((p) =>
                            p.id === profile.id
                              ? {
                                  ...p,
                                  settings: {
                                    ...p.settings,
                                    [`${kind}Volume`]: value,
                                  },
                                }
                              : p,
                          ),
                        }));
                      }}
                    />
                    <label>
                      <input
                        type="checkbox"
                        aria-label={t("{v0}をミュート", {
                          v0: kind === "ambient" ? t("環境音") : t("効果音"),
                        })}
                        disabled={locked || busy}
                        checked={profile.settings[`${kind}Muted`]}
                        onChange={(e) => {
                          const value = e.target.checked;
                          void update((d) => ({
                            ...d,
                            profiles: d.profiles.map((p) =>
                              p.id === profile.id
                                ? {
                                    ...p,
                                    settings: {
                                      ...p.settings,
                                      [`${kind}Muted`]: value,
                                    },
                                  }
                                : p,
                            ),
                          }));
                        }}
                      />{" "}
                      {t("ミュート")}
                    </label>
                  </div>
                ))}
              </section>
              <section className="panel">
                <h2>{t("このブラウザのデータ")}</h2>
                <p>
                  {t(
                    "記録はこの端末の、このブラウザだけに保存されます。端末間の同期はしません。ブラウザのデータを消すと記録が失われることがあります。プライベートブラウズでは残らない場合があります。",
                  )}
                </p>
                <p>
                  {t(
                    "保存内容：ニックネーム・設定・プレイしたレベル・測定結果・完了したプレイ・キーごとの正誤数・釣果。入力した文章の生ログは保存しません。",
                  )}
                </p>
                <p className="small-note">
                  {t(
                    "写真{v0}種・イラスト{v1}種／仮素材{v2}種。生態情報とサイズ設定は最終確認前です。",
                    { v0: assetCounts.photos, v1: assetCounts.illustrations, v2: assetCounts.placeholders },
                  )}
                </p>
                <div className="data-actions">
                  <button className="button secondary" onClick={() => navigate("credits")}>{t("素材・出典・ライセンス")}</button>
                  <button
                    className="button danger"
                    disabled={busy || locked}
                    onClick={() =>
                      setConfirm({
                        title: t("「{v0}」を削除しますか？", {
                          v0: profile.name,
                        }),
                        text: t(
                          "この船長の釣果・図鑑・成長記録・設定をすべて削除します。元には戻せません。ほかの船長の記録は残ります。",
                        ),
                        action: () => {
                          void update((d) => ({
                            ...d,
                            activeProfileId: null,
                            profiles: d.profiles.filter(
                              (p) => p.id !== profile.id,
                            ),
                          })).then(() => navigate("profiles"));
                        },
                      })
                    }
                  >
                    {t("この船長を削除")}
                  </button>
                  <button
                    className="text-button danger-text"
                    disabled={busy}
                    onClick={() =>
                      setConfirm({
                        title: t("すべての記録を初期化しますか？"),
                        text: t(
                          "このブラウザの全船長と全記録を削除します。元には戻せません。",
                        ),
                        action: () => {
                          void repo
                            .reset()
                            .then(() => window.location.reload())
                            .catch((e) => setError(e.message));
                        },
                      })
                    }
                  >
                    {t("全船長のデータを初期化")}
                  </button>
                </div>
              </section>
            </main>
          )}
          {!activeRun && (
            <footer className="site-footer">
              <span>
                <Icon name="wave" size={19} /> {t(config.appName)}
              </span>
              <p>{t("あせらず、たのしく、ひと文字ずつ。")}</p>
              <span className="footer-note">
                {t("キーボードで遊ぶ海釣り · ローカル保存")}
              </span>
              <button className="text-button credits-link" onClick={() => navigate("credits")} aria-current={screen === "credits" ? "page" : undefined}>{t("素材・出典・ライセンス")}</button>
            </footer>
          )}
          {editor && (
            <ProfileEditor
              profile={editor === "new" ? null : editor}
              busy={busy}
              onClose={() => setEditor(null)}
              onSave={(name, iconId) => {
                if (locked) return;
                const created =
                  editor === "new"
                    ? newProfile(name, iconId, language)
                    : { ...editor, name, iconId };
                void update((d) => ({
                  ...d,
                  activeProfileId: created.id,
                  profiles:
                    editor === "new"
                      ? [...d.profiles, created]
                      : d.profiles.map((p) =>
                          p.id === created.id ? created : p,
                        ),
                })).then(() => {
                  if (
                    dataRef.current.profiles.some(
                      (p) => p.id === created.id && p.name === name,
                    )
                  ) {
                    setEditor(null);
                    navigate("home");
                  }
                });
              }}
            />
          )}
          {confirm && (
            <Modal title={confirm.title} onClose={() => setConfirm(null)}>
              <p>{confirm.text}</p>
              <div className="modal-actions">
                <button
                  className="button secondary"
                  onClick={() => setConfirm(null)}
                >
                  {t("キャンセル")}
                </button>
                <button
                  className="button danger"
                  onClick={() => {
                    confirm.action();
                    setConfirm(null);
                  }}
                >
                  {t("確認して実行")}
                </button>
              </div>
            </Modal>
          )}
          {initial.error && data.profiles.length === 0 && (
            <div className="recovery-box">
              <p>
                {t(
                  "読み込めない保存データはそのまま保護しています。ブラウザのデータを確認してください。",
                )}
              </p>
              <button
                className="text-button danger-text"
                onClick={() =>
                  setConfirm({
                    title: t("読めないデータを削除しますか？"),
                    text: t(
                      "このブラウザの全記録を削除して最初から始めます。元には戻せません。",
                    ),
                    action: () => {
                      void repo
                        .reset()
                        .then(() => window.location.reload())
                        .catch((e) => setError(e.message));
                    },
                  })
                }
              >
                {t("確認して初期化する")}
              </button>
            </div>
          )}
        </>
      }
    </I18nContext.Provider>
  );
}
function Hero({onStart,label,button,disabled=false,onCollection,onRecords}:{onStart:()=>void;label:string;button:string;disabled?:boolean;onCollection?:()=>void;onRecords?:()=>void}) {
  const {t}=useI18n();
  return <section className="hero title-hero" data-testid="title-hero">
    <img className="title-art" src={`${import.meta.env.BASE_URL}assets/pixel2d/title/title_screen.png`} alt="" width="1672" height="941"/>
    <h1 className="app-title">{t(config.appName)}</h1>
    <div className="title-actions"><p>{label}</p><div className="title-buttons">
      <button className="button coral" onClick={onStart} disabled={disabled}>{button}</button>
      {onCollection&&<button className="button secondary" onClick={onCollection} disabled={disabled}>{t("図鑑をひらく")}</button>}
      {onRecords&&<button className="button secondary" onClick={onRecords} disabled={disabled}>{t("きろくを見る")}</button>}
    </div></div>
  </section>;
}
function ProfileEditor({
  profile,
  busy,
  onSave,
  onClose,
}: {
  profile: PlayerProfile | null;
  busy: boolean;
  onSave: (name: string, icon: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(profile?.name ?? ""),
    [icon, setIcon] = useState(profile?.iconId ?? config.icons[0]);
  return (
    <Modal
      title={profile ? t("船長のプロフィール") : t("新しい船長をつくろう")}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave(name.trim(), icon);
        }}
      >
        <label className="field-label" htmlFor="nickname">
          {t("ニックネーム")}
        </label>
        <input
          id="nickname"
          autoComplete="off"
          data-autofocus
          maxLength={config.maxProfileNameLength}
          placeholder={t("例：うみまる")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <p className="small-note">
          {t("本名はいりません。{v0}文字まで。", {
            v0: config.maxProfileNameLength,
          })}
        </p>
        <fieldset className="icon-selector">
          <legend>{t("船長のマーク")}</legend>
          {config.icons.map((id) => (
            <label key={id} className={icon === id ? "selected" : ""}>
              <input
                type="radio"
                name="icon"
                checked={icon === id}
                value={id}
                onChange={() => setIcon(id)}
              />
              <Icon name={id} size={30} />
              <span className="sr-only">
                {
                  (
                    {
                      sailboat: t("帆船"),
                      fish: t("魚"),
                      shell: t("貝"),
                      anchor: t("いかり"),
                      sun: t("太陽"),
                      whale: t("クジラ"),
                    } as Record<string, string>
                  )[id]
                }
              </span>
            </label>
          ))}
        </fieldset>
        <button
          type="submit"
          className="button primary full"
          disabled={busy || !name.trim()}
        >
          {profile ? t("変更を保存") : t("この船長ではじめる")}
        </button>
      </form>
    </Modal>
  );
}
function Setup({
  practiceMode, onModeChange, assessmentTrack, onTrackChange,
  profile,
  options,
  setOptions,
  onStart,
  disabled,
}: {
  practiceMode: PracticeMode;
  onModeChange: (mode: PracticeMode) => void;
  assessmentTrack: Language;
  onTrackChange: (track: Language) => void;
  profile: PlayerProfile;
  options: GameOptions;
  setOptions: (o: GameOptions) => void;
  onStart: () => void;
  disabled: boolean;
}) {
  const { t, spots, levels } = useI18n();
  const [mobileNotice, setMobileNotice] = useState(false);
  const measuring = practiceMode === "assessment";
  const caughtSpecies = collection(profile.sessions);
  const caught = Object.keys(caughtSpecies).length;
  const openSpots = unlockedSpots(profile);
  const spotCatches = new Map<string, number>();
  for (const session of profile.sessions) spotCatches.set(session.spotId, (spotCatches.get(session.spotId) ?? 0) + 1);
  return (
    <main id="main" className="page setup-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">PLAN YOUR NEXT CATCH</span>
          <h1>{measuring ? t("自分に合うレベルを測ろう") : t("今日は、どの海へ？")}</h1>
          <p>{measuring ? t("レベル1から開始。完答後、間違いなしなら上がり、誤入力があれば下がります。") : t("魚を釣った数や種類に応じて、新しい釣り場が開きます。")}</p>
        </div>
        <Icon name="sailboat" size={48} />
      </div>
      {!measuring && <section className="setup-section">
        <div className="section-heading">
          <h2>{t("釣り場をえらぶ")}</h2>
          <span>{t("いろいろ釣ると、新しい海へ。")}</span>
        </div>
        <div className="spot-grid" role="group" aria-label={t("釣り場")}>
          {spots.map((s) => {
            const open = openSpots.includes(s.id as SpotId);
            const species = spotSpecies(s.id as SpotId);
            return (
              <button
                key={s.id}
                aria-pressed={options.spotId === s.id}
                className={`spot-card ${options.spotId === s.id ? "selected" : ""} ${!open ? "locked" : ""}`}
                disabled={!open}
                onClick={() =>
                  setOptions({ ...options, spotId: s.id as SpotId })
                }
              >
                <div className="spot-preview">
                  <img className="spot-pixel-preview" src={`${import.meta.env.BASE_URL}assets/pixel2d/${pixelConfig.stages[s.id as SpotId].preview}?v=${pixelConfig.stages[s.id as SpotId].previewVersion}`} alt="" width={pixelConfig.width} height={pixelConfig.height} draggable={false} />
                  {!open && (
                    <span className="spot-lock">
                      <Icon name="lock" />
                    </span>
                  )}
                </div>
                <span className="spot-title">
                  {s.name}
                  {options.spotId === s.id && <Icon name="check" size={19} />}
                </span>
                <span>{s.subtitle}</span>
                {open ? (
                  <small>{t("解放ずみ")}<br />{t("登場 {v0}種・捕獲済み {v1}種",{v0:species.length,v1:species.filter(f=>caughtSpecies[f.id]).length})}<br />{t("この場所で {v0}匹捕獲",{v0:spotCatches.get(s.id) ?? 0})}</small>
                ) : (
                  <small>
                    {t("通算")} {Math.min(profile.sessions.length, s.captures)}/
                    {s.captures}
                    {t("匹")}
                    <br />
                    {t("または 図鑑")} {Math.min(caught, s.species)}/{s.species}
                    {t("種")}
                  </small>
                )}
              </button>
            );
          })}
        </div>
      </section>}
      <div className="setup-columns">
        <section className="panel">
          {measuring ? <>
            <h2>{t("測定する問題")}</h2>
            <div className="field-label"><label htmlFor="assessment-track">{t("問題の言語")}</label><select id="assessment-track" value={assessmentTrack} onChange={event => onTrackChange(event.target.value === "en" ? "en" : "ja")}><option value="ja">{t("日本語（JP1〜JP8）")}</option><option value="en">{t("英語（EN1〜EN6）")}</option></select></div>
            <p>{t("間違えても、最後まで入力してから次の問題へ進みます。間違いなしなら1レベル上がり、1回でも誤入力があれば1レベル下がります。時間は問題が変わっても続きます。")}</p>
            <p>{t("直近{v0}問の回答レベルの中央値（偶数なら低い側）を目安にします。{v1}問未満では判定しません。", { v0: assessmentConfig.settlingResponses, v1: assessmentConfig.minimumResponses })}</p>
            <p>{t("最初の文字を打つとスタートします。")}</p>
            <p className="small-note">{t("測定は短時間の目安です。入力が少ないときは、判定できないことがあります。")}</p>
          </> : <>
          <h2>{t("練習レベル")}</h2>
          <div className="level-grid" role="group" aria-label={t("練習レベル")}>
            {levels.map((l) => (
              <button
                key={l.id}
                aria-pressed={options.levelId === l.id}
                className={`level-card ${options.levelId === l.id ? "selected" : ""}`}
                onClick={() =>
                  setOptions({ ...options, levelId: l.id as LevelId })
                }
              >
                <strong>{l.name}</strong>
                <span>{l.hint}</span>
                {options.levelId === l.id && <Icon name="check" size={18} />}
              </button>
            ))}
          </div>
          </>}
        </section>
        <div className="stack">
      <div className="launch-panel">
        <div>
          <strong>
            {measuring ? t("レベル測定 · {v0}", { v0: assessmentTrack === "ja" ? t("日本語") : t("英語") }) : t("{v0} · {v1} · {v2}秒", {
              v0: spots.find((s) => s.id === options.spotId)?.name,
              v1: options.levelId,
              v2: options.durationSeconds,
            })}
          </strong>
          <p>{t("キーボードを用意して、日本語入力（IME）をOFFにしよう。")}</p>
          <span className="mobile-only">
            {t(
              "スマートフォンでは図鑑・成長記録を見られます。プレイには物理キーボードが必要です。",
            )}
          </span>
        </div>
        <button
          className="button coral large"
          disabled={disabled}
          onClick={() => {
            if (window.innerWidth < 600 && !mobileNotice) setMobileNotice(true);
            else onStart();
          }}
        >
          <Icon name="anchor" />
          {measuring ? t("レベル測定をはじめる") : t(options.spotId === "diving" ? "素潜りをはじめる" : "釣りをはじめる")}
        </button>
      </div>
          <section className="panel">
            <h2>{measuring ? t("測定時間") : t("練習時間")}</h2>
            <div className="segmented" role="group" aria-label={measuring ? t("測定時間") : t("練習時間")}>
              {(measuring ? assessmentConfig.durations : config.durations).map((d) => (
                <button
                  key={d}
                  aria-pressed={options.durationSeconds === d}
                  onClick={() =>
                    setOptions({ ...options, durationSeconds: d as Duration })
                  }
                >
                  {d}
                  <small>{t("秒")}</small>
                </button>
              ))}
            </div>
            <p className="small-note">
              {measuring ? t("測定全体の制限時間です。問題が変わっても時間は戻りません。") : t("キャストや演出の時間は含みません。")}
            </p>
          </section>
          <section className="panel">
            <h2>{t("練習モード")}</h2>
            {(
              [
                [
                  "normal",
                  t("通常練習"),
                  t("いろいろな言葉を、まんべんなく。"),
                ],
                [
                  "weakness",
                  t("苦手克服"),
                  t("まちがえやすいキーを、少し多めに。"),
                ],
                ["assessment", t("レベル測定"), t("完答するたびにレベルが上下。自分に合うレベルを見つけよう。")],
              ] as const
            ).map(([mode, label, desc]) => (
              <label className="mode-option" key={mode}>
                <input
                  type="radio"
                  name="mode"
                  checked={practiceMode === mode}
                  onChange={() =>
                    onModeChange(mode)
                  }
                />
                <span>
                  <strong>{label}</strong>
                  <small>{desc}</small>
                </span>
              </label>
            ))}
            <p className="small-note">
              {measuring ? t("測定中は釣果を増やさず、測定結果だけを船長の記録に保存します。") : t("記録が少ないときは、通常の出題になります。")}
            </p>
          </section>
        </div>
      </div>
      {mobileNotice && (
        <Modal
          title={t("キーボードの準備はできた？")}
          onClose={() => setMobileNotice(false)}
        >
          <p>
            {t(
              "ゲームには物理キーボードを使います。外付けキーボードがあれば、このまま遊べます。",
            )}
          </p>
          <button className="button primary" onClick={onStart}>
            {t("キーボードでプレイする")}
          </button>
        </Modal>
      )}
    </main>
  );
}
function Result({
  result,
  saving,
  unsaved,
  onRetry,
  onSetup,
  onBook,
  disabled,
}: {
  result: {
    session: PlaySession;
    isNew: boolean;
    best: boolean;
    unlocks: string[];
  };
  saving: boolean;
  unsaved: boolean;
  onRetry: () => void;
  onSetup: () => void;
  onBook: () => void;
  disabled: boolean;
}) {
  const { t, fishName, fishDescription, spots } = useI18n();
  const [showSource, setShowSource] = useState(false);
  const s = result.session,
    f = fishById.get(s.catch.fishId)!;
  return (
    <main id="main" className="page result-page">
      <div className="result-heading">
        <span className="eyebrow">A NEW STORY FROM THE SEA</span>
        <h1>
          {f.id === "starfish"
            ? t("海の星に、こんにちは！")
            : t(s.spotId === "diving" ? "捕まえた！ おつかれさま！" : "釣れた！ おつかれさま！")}
        </h1>
        <p>
          {f.id === "starfish"
            ? t("ヒトデも、海のすてきななかま。次の出会いも楽しみだね。")
            : t("ひと文字ずつのがんばりが、この一匹に。")}
        </p>
      </div>
      {isPerfect(s) && <section className="perfect-celebration" role="status" data-testid="perfect-celebration"><h2>{t("パーフェクト！ すごい！")}</h2><p>{t("ミスなしで最後まで！ ていねいに打てたね！")}</p>{s.perfectBonusApplied && <p>{t("パーフェクトボーナスで、高レアの生き物が出やすくなったよ！")}</p>}</section>}
      <div className="result-layout">
        <section className={`catch-card ${result.isNew ? "new-species" : ""}`}>
          <div className="catch-badges">
            {result.isNew && (
              <span>{t("はじめての出会い · 図鑑に登録！")}</span>
            )}
            {result.best && (
              <span className="best">{t("レベル別スコア新記録")}</span>
            )}
          </div>
          <FishImage fish={f} pixel showCredit={false} />
          <RarityBadge fish={f} />
          <div className="catch-name">
            <h2>{fishName(f)}</h2>
            <button type="button" className="artwork-source-link" aria-haspopup="dialog" onClick={() => setShowSource(true)}>{t("出典")}</button>
          </div>
          <span className="english-name">{f.englishName}</span>
          <div className="catch-size">
            <strong>
              {s.catch.lengthCm.toFixed(1)}
              <small>cm</small>
            </strong>
            <strong>
              {s.catch.weightKg.toFixed(3)}
              <small>kg</small>
            </strong>
          </div>
          <p className="small-note">
            {t("{v0} · 重量はゲーム用の推定値", { v0: t(f.measurement) })}
          </p>
          <p>{fishDescription(f)}</p>
          <p className="small-note">{t("生態説明は最終確認前です。")}</p>
        </section>
        <section className="panel result-score">
          <span className="eyebrow">TODAY'S TYPING</span>
          <h2>{t("今回のきろく")}</h2>
          <div className="score-large">
            <strong>{s.normalizedScore.toFixed(1)}</strong>
            <span>{t("60秒換算スコア")}</span>
          </div>
          <div className="result-metrics">
            {[
              [t(s.spotId==="diving" ? "探索ポイント" : "巻き取りポイント"), s.points],
              [t("正解キー入力数"), s.correct],
              [t("誤入力数"), s.incorrect],
              [t("正解率"), `${s.accuracy.toFixed(1)}%`],
              ["CPM", s.cpm.toFixed(1)],
              [t(s.comboUnit === "question" ? "最大コンボ（問題）" : "旧最大コンボ（文字）"), s.maxCombo],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <p className="small-note">
            {t("CPM＝1分あたりの正解した物理キー数。")}
            <br />
            {s.levelId} · {s.durationSeconds}
            {t("秒 ·")} {s.mode === "normal" ? t("通常練習") : t("苦手克服")}{" "}
            {t("· 釣果ランク")}{" "}
            {s.catchRank ? `R${s.catchRank}` : t("特殊枠（ヒトデ）")}
          </p>
          <p className="save-status" role="status">
            <Icon name={unsaved ? "lock" : "check"} size={18} />
            {saving
              ? t("記録を保存しています…")
              : unsaved
                ? t("この結果はまだ保存できていません")
                : t("このブラウザに保存しました")}
          </p>
        </section>
      </div>
      {result.unlocks.map((name) => (
        <div className="unlock-banner" key={name}>
          <Icon name="sailboat" />
          <strong>
            {t("新しい釣り場「{v0}」が解放されたよ！", {
              v0: spots.find((spot) => spot.id === name)?.name ?? name,
            })}
          </strong>
        </div>
      ))}
      <div className="result-actions">
        <button
          className="button coral large"
          disabled={disabled}
          onClick={onRetry}
        >
          {t("同じ条件でもう一度")}
        </button>
        <button className="button secondary" onClick={onSetup}>
          {t("条件を変える")}
        </button>
        <button className="button secondary" onClick={onBook}>
          {t("図鑑を見る")}
        </button>
      </div>
      {showSource && <ArtworkSourceDialog fish={f} pixel onClose={() => setShowSource(false)} />}
    </main>
  );
}
