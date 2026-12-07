import { useI18n } from "../../i18n/context";
import { Icon } from "../../components/Icon";
const fingers: Record<string, number> = {};
[
  "1qaz",
  "2wsx",
  "3edc",
  "45rtfgvb",
  "67yuhjnm",
  "8ik,",
  "9ol.",
  "0p;-=[]\\/",
].forEach((letters, i) => {
  for (const c of letters) fingers[c] = i;
});
const names = [
  "左小指",
  "左薬指",
  "左中指",
  "左人差し指",
  "右人差し指",
  "右中指",
  "右薬指",
  "右小指",
];
export function KeyboardGuide({
  nextKeys,
  primary,
  layout,
}: {
  nextKeys: string[];
  primary: string;
  layout: "JIS" | "US";
}) {
  const { t } = useI18n();

  const rows =
    layout === "JIS"
      ? ["1234567890-^", "qwertyuiop@[", "asdfghjkl;:]", "zxcvbnm,./"]
      : ["1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"];
  const normalized = nextKeys.map((k) => k.toLowerCase());
  const needsShift = nextKeys.some(
    (k) => /[A-Z!?]/.test(k) || (layout === "JIS" && k === "'"),
  );
  const physical = (k: string) =>
    k === "!" ? "1" : k === "?" ? "/" : k === "'" && layout === "JIS" ? "7" : k;
  const nextPhysical = normalized.map(physical);
  return (
    <div
      className="keyboard-guide"
      aria-label={t("{v0}配列キーボード。次のキー {v1}", {
        v0: layout,
        v1: nextKeys.join(t(" または ")),
      })}
    >
      <div className="keyboard-top">
        <span>
          <Icon name="check" size={15} /> {t("次のキー")}{" "}
          <strong>{primary === " " ? t("空白") : primary}</strong>
        </span>
        <span>
          {t("{v0}配列 {v1}", {
            v0: layout,
            v1: needsShift && t("・Shiftも押そう"),
          })}
        </span>
      </div>
      {rows.map((row, i) => (
        <div
          className="keyboard-row"
          key={row}
          style={{
            paddingLeft: `${i * 1.2}rem`,
            paddingRight: `${(3 - i) * 0.7}rem`,
          }}
        >
          {i === 3 && (
            <kbd className={needsShift ? "key active" : "key"}>shift</kbd>
          )}
          {Array.from(row).map((k) => (
            <kbd
              key={k}
              className={`key finger-${fingers[k] ?? 7} ${nextPhysical.includes(k) ? (k === physical(primary.toLowerCase()) ? "active" : "alternative") : ""}`}
            >
              {k.toUpperCase()}
            </kbd>
          ))}
          {i === 3 && (
            <kbd className={needsShift ? "key active" : "key"}>shift</kbd>
          )}
        </div>
      ))}
      <div className="keyboard-row">
        <kbd
          className={`key space ${normalized.includes(" ") ? "active" : ""}`}
        >
          {t("space ・ 両手の親指")}
        </kbd>
      </div>
      <div className="finger-legend">
        {names.map((name, i) => (
          <span key={t(name)} className={`finger-${i}`}>
            <i />
            {t(name)}
          </span>
        ))}
      </div>
      {nextKeys.length > 1 && (
        <p className="keyboard-alternatives">
          {t("別の入力もOK：{v0}（枠線のキーも使えます）", {
            v0: nextKeys.map((k) => (k === " " ? t("空白") : k)).join(" / "),
          })}
        </p>
      )}
    </div>
  );
}
