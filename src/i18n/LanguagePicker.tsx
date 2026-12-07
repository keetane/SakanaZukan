import type { Language } from "../types";
import { isLanguage } from "./core";
import { useI18n } from "./context";
export function LanguagePicker({
  onChange,
  disabled = false,
}: {
  onChange: (language: Language) => void;
  disabled?: boolean;
}) {
  const { language, t } = useI18n();
  return (
    <label className="language-picker">
      <span>{t("表示言語")}</span>
      <select
        aria-label={t("表示言語")}
        data-testid="language-switch"
        value={language}
        disabled={disabled}
        onChange={(e) => {
          if (isLanguage(e.target.value)) onChange(e.target.value);
        }}
      >
        <option value="ja" lang="ja">
          日本語
        </option>
        <option value="en" lang="en">
          English
        </option>
      </select>
    </label>
  );
}
