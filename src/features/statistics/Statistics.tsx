import { useI18n } from "../../i18n/context";
import { useState } from "react";
import type { LevelId, PlayerProfile } from "../../types";
import { aggregate, localDate } from "./aggregate";
import config from "../../data/settings.json";
import { fishById } from "../fishing/catch";
import { Icon } from "../../components/Icon";
import { AssessmentHistory } from "../assessment/AssessmentResult";
export function Statistics({ profile, onPractice }: { profile: PlayerProfile; onPractice?: (level: LevelId) => void }) {
  const { t, levels, fishName, formatDateTime, formatMonth, weekdays } =
    useI18n();

  const [level, setLevel] = useState("all"),
    [mode, setMode] = useState("all"),
    [period, setPeriod] = useState("all"),
    [page, setPage] = useState(1);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = localDate();
  const cutoff = new Date();
  if (period !== "all") cutoff.setDate(cutoff.getDate() - Number(period) + 1);
  const sessions = profile.sessions.filter(
    (s) =>
      (level === "all" || s.levelId === level) &&
      (mode === "all" || s.mode === mode) &&
      (period === "all" || s.localDate >= localDate(cutoff)),
  );
  const a = aggregate(sessions),
    recent = sessions.slice(-config.chartSessions);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const history = [...sessions]
    .reverse()
    .slice(0, page * config.historyPageSize);
  const weak = Object.entries(a.keys)
    .filter(
      ([, s]) => s.correct + s.incorrect >= config.weakness.minimumAttempts,
    )
    .sort(
      (x, y) =>
        y[1].incorrect / (y[1].correct + y[1].incorrect) -
        x[1].incorrect / (x[1].correct + x[1].incorrect),
    )
    .slice(0, 10);
  const maxCPM = Math.max(60, ...recent.map((s) => s.cpm));
  const line = (field: "cpm" | "accuracy") =>
    recent
      .map(
        (s, i) =>
          `${30 + (i * 640) / Math.max(1, recent.length - 1)},${170 - (s[field] / (field === "cpm" ? maxCPM : 100)) * 140}`,
      )
      .join(" ");
  const changeFilter = (fn: (v: string) => void, value: string) => {
    fn(value);
    setPage(1);
  };
  return (
    <main id="main" className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">LITTLE STEPS, BIG OCEAN</span>
          <h1>{t("成長のきろく")}</h1>
          <p>{t("昨日よりひと文字。その積み重ねを見てみよう。")}</p>
        </div>
        <Icon name="chart" size={46} />
      </div>
      <div className="filter-bar">
        <label>
          {t("レベル")}
          <select
            value={level}
            onChange={(e) => changeFilter(setLevel, e.target.value)}
          >
            <option value="all">{t("すべてのレベル")}</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("モード")}
          <select
            value={mode}
            onChange={(e) => changeFilter(setMode, e.target.value)}
          >
            <option value="all">{t("すべてのモード")}</option>
            <option value="normal">{t("通常練習")}</option>
            <option value="weakness">{t("苦手克服")}</option>
          </select>
        </label>
        <label>
          {t("期間")}
          <select
            value={period}
            onChange={(e) => changeFilter(setPeriod, e.target.value)}
          >
            <option value="all">{t("すべての期間")}</option>
            <option value="7">{t("最近7日")}</option>
            <option value="30">{t("最近30日")}</option>
            <option value="90">{t("最近90日")}</option>
          </select>
        </label>
      </div>
      <div className="stats-grid">
        {[
          [t("総プレイ回数"), a.plays, t("回")],
          [
            t("累計練習時間"),
            Math.floor(a.seconds / 60),
            t("分 ") + (a.seconds % 60) + t("秒"),
          ],
          [t("累計正解キー"), a.correct, t("回")],
          [t("平均CPM"), a.cpm.toFixed(1), t("正解キー / 分")],
          [t("平均正解率"), a.accuracy.toFixed(1), "%"],
          [t("最大コンボ（問題）"), a.maxCombo, t("問")],
          [t("旧最大コンボ（文字）"), a.legacyMaxCombo, t("文字")],
        ].map(([label, value, unit]) => (
          <div className="stat-card" key={label}>
            <span>{label}</span>
            <strong>
              {value}
              <small>{unit}</small>
            </strong>
          </div>
        ))}
      </div>
      {!sessions.length && (
        <div className="empty-state">
          <Icon name="sailboat" size={50} />
          <h2>{t("はじめの一歩は、ここから。")}</h2>
          <p>
            {t(
              "釣りを終えると、成長のきろくがここに残ります。絞り込みを変えると、ほかの記録も確認できます。",
            )}
          </p>
        </div>
      )}
      <section className="panel">
        <div className="section-heading">
          <h2>{t("成長グラフ")}</h2>
          <span>
            {t("直近{v0}プレイ · 入力数は物理キー", {
              v0: config.chartSessions,
            })}
          </span>
        </div>
        <div className="chart-legend">
          <span className="cpm-line">{t("━ CPM（左軸）")}</span>
          <span className="accuracy-line">{t("┄ 正解率（右軸）")}</span>
        </div>
        <svg
          className="growth-chart"
          viewBox="0 0 720 210"
          role="img"
          aria-label={t(
            "CPMと正解率の推移。正確な値は下のプレイ履歴の表で確認できます。",
          )}
        >
          <g stroke="#dce5e3">
            {[30, 100, 170].map((y) => (
              <path key={y} d={`M30 ${y}H670`} />
            ))}
          </g>
          <g fill="#537071" fontSize="13">
            <text x="0" y="33">
              {Math.ceil(maxCPM)}
            </text>
            <text x="5" y="174">
              0
            </text>
            <text x="680" y="33">
              100%
            </text>
            <text x="680" y="174">
              0%
            </text>
          </g>
          {recent.length > 0 && (
            <>
              <polyline
                points={line("cpm")}
                fill="none"
                stroke="#14796f"
                strokeWidth="3"
              />
              <polyline
                points={line("accuracy")}
                fill="none"
                stroke="#a65131"
                strokeDasharray="6 5"
                strokeWidth="2.5"
              />
              {recent.map((s, i) => (
                <circle
                  key={s.id}
                  cx={30 + (i * 640) / Math.max(1, recent.length - 1)}
                  cy={170 - (s.cpm / maxCPM) * 140}
                  r="4"
                  fill="#14796f"
                >
                  <title>
                    {t("{v0} CPM {v1} / 正解率 {v2}%", {
                      v0: s.localDate,
                      v1: s.cpm.toFixed(1),
                      v2: s.accuracy.toFixed(1),
                    })}
                  </title>
                </circle>
              ))}
            </>
          )}
          <text x="30" y="200" fill="#537071" fontSize="13">
            {recent[0]?.localDate ?? t("まだ記録がありません")}
          </text>
          <text x="670" y="200" textAnchor="end" fill="#537071" fontSize="13">
            {recent.at(-1)?.localDate}
          </text>
        </svg>
      </section>
      <div className="two-columns">
        <section className="panel">
          <div className="section-heading">
            <h2>{t("練習カレンダー")}</h2>
            <div className="month-buttons">
              <button
                aria-label={t("前の月")}
                onClick={() =>
                  setMonth(
                    new Date(month.getFullYear(), month.getMonth() - 1, 1),
                  )
                }
              >
                ‹
              </button>
              <span>{formatMonth(month)}</span>
              <button
                aria-label={t("次の月")}
                onClick={() =>
                  setMonth(
                    new Date(month.getFullYear(), month.getMonth() + 1, 1),
                  )
                }
              >
                ›
              </button>
            </div>
          </div>
          <div className="calendar">
            {weekdays.map((d) => (
              <span className="weekday" key={d}>
                {d}
              </span>
            ))}
            {Array.from({ length: month.getDay() }, (_, i) => (
              <span key={`blank${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = localDate(
                  new Date(month.getFullYear(), month.getMonth(), i + 1),
                ),
                count = a.calendar[date] ?? 0;
              return (
                <div
                  key={date}
                  className={`${count ? "practiced" : ""} ${date === today ? "today" : ""}`}
                  aria-label={t("{v0} {v1}回練習", { v0: date, v1: count })}
                >
                  <span>{i + 1}</span>
                  {count > 0 && <small>{t("{v0}回", { v0: count })}</small>}
                </div>
              );
            })}
          </div>
        </section>
        <section className="panel">
          <h2>{t("次に練習したいキー")}</h2>
          <p className="small-note">
            {t(
              "本来押すべきだったキーの誤入力率。{v0}回以上の記録から表示します。",
              { v0: config.weakness.minimumAttempts },
            )}
          </p>
          {!weak.length ? (
            <p className="muted">
              {t("もう少し練習すると、ここにヒントが見つかります。")}
            </p>
          ) : (
            weak.map(([key, s]) => (
              <div className="weak-key" key={key}>
                <kbd>{key === " " ? t("空白") : key}</kbd>
                <progress
                  value={s.incorrect}
                  max={s.correct + s.incorrect}
                  aria-label={t("{v0}の誤入力率", { v0: key })}
                />
                <strong>
                  {((s.incorrect / (s.correct + s.incorrect)) * 100).toFixed(1)}
                  %
                </strong>
                <small>
                  {t("{v0}回判定", { v0: s.correct + s.incorrect })}
                </small>
              </div>
            ))
          )}
        </section>
      </div>
      <section className="panel">
        <h2>{t("レベル別の自己ベスト")}</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{t("レベル")}</th>
                <th>{t("換算スコア")}</th>
                <th>CPM</th>
                <th>{t("正解率")}</th>
              </tr>
            </thead>
            <tbody>
              {levels.map((l) => (
                <tr key={l.id}>
                  <th>{l.name}</th>
                  <td>{a.best[l.id]?.normalizedScore.toFixed(1) ?? "—"}</td>
                  <td>{a.best[l.id]?.cpm.toFixed(1) ?? "—"}</td>
                  <td>
                    {a.best[l.id]
                      ? `${a.best[l.id].accuracy.toFixed(1)}%`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>{t("プレイ履歴")}</h2>
        <div className="table-scroll">
          <table>
            <caption>
              {t(
                "CPMは1分あたりの正解した物理キー数。重量はゲーム内の推定値です。",
              )}
            </caption>
            <thead>
              <tr>
                <th>{t("日時")}</th>
                <th>{t("条件")}</th>
                <th>{t("釣果")}</th>
                <th>{t("換算スコア")}</th>
                <th>{t("正解 / 誤入力")}</th>
                <th>CPM</th>
                <th>{t("正解率")}</th>
                <th>{t("最大コンボ")}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((s) => (
                <tr key={s.id}>
                  <td>{formatDateTime(s.endedAt)}</td>
                  <td>
                    {s.levelId} · {s.durationSeconds}
                    {t("秒")}
                    <br />
                    {s.mode === "normal" ? t("通常練習") : t("苦手克服")}
                  </td>
                  <td>
                    {fishName(fishById.get(s.catch.fishId)!)}
                    <small className="block">
                      {s.catch.lengthCm.toFixed(1)}cm ·{" "}
                      {s.catch.weightKg.toFixed(3)}kg
                    </small>
                  </td>
                  <td>{s.normalizedScore.toFixed(1)}</td>
                  <td>
                    {s.correct} / {s.incorrect}
                  </td>
                  <td>{s.cpm.toFixed(1)}</td>
                  <td>{s.accuracy.toFixed(1)}%</td>
                  <td>{s.maxCombo} {t(s.comboUnit === "question" ? "問" : "文字（旧記録）")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {history.length < sessions.length && (
          <button
            className="button secondary"
            onClick={() => setPage((n) => n + 1)}
          >
            {t("もっと見る")}
          </button>
        )}
      </section>
      <AssessmentHistory profile={profile} onPractice={onPractice} />
    </main>
  );
}
