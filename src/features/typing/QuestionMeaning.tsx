import type { Question } from "../../types";
import meaningsJa from "../../data/questions/meanings.ja.json";
import { useI18n } from "../../i18n/context";

export const questionMeanings: Readonly<Record<string, string>> = meaningsJa;

export function QuestionMeaning({ question }: { question: Question }) {
  const { t, language } = useI18n();
  const meaning = question.levelId.startsWith("EN") ? questionMeanings[question.id] : undefined;
  if (!meaning) return null;
  return <p className="question-meaning" lang="ja" data-testid="question-meaning">
    <span className="meaning-label" lang={language}>{t("日本語の意味：")}</span>{meaning}
  </p>;
}
