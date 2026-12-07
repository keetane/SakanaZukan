import messages from "./en.json";
import fishDescriptions from "./fish.en.json";
import type { Fish, Language } from "../types";
import rawSpots from "../data/fishingSpots.json";
import rawLevels from "../data/levels.json";

export type Variables = Record<
  string,
  string | number | boolean | null | undefined
>;
export const englishMessages: Record<string, string> = messages;
export const englishFishDescriptions: Record<string, string> = fishDescriptions;
export function isLanguage(value: unknown): value is Language {
  return value === "ja" || value === "en";
}
export function translate(
  language: Language,
  message: string,
  variables: Variables = {},
): string {
  const template =
    language === "en" && Object.hasOwn(englishMessages, message)
      ? englishMessages[message]
      : message;
  // Single-pass replacement keeps user names containing braces as plain text.
  return template.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (original, key) => {
    if (!Object.hasOwn(variables, key)) return original;
    const value = variables[key];
    return value == null || typeof value === "boolean" ? "" : String(value);
  });
}
export function createI18n(language: Language) {
  const locale = language === "en" ? "en-US" : "ja-JP";
  const t = (message: string, variables?: Variables) =>
    translate(language, message, variables);
  return {
    language,
    locale,
    t,
    fishName: (fish: Fish) =>
      language === "en" ? fish.englishName : fish.name,
    fishDescription: (fish: Fish) =>
      language === "en"
        ? (englishFishDescriptions[fish.id] ?? fish.description)
        : fish.description,
    formatDate: (value: string | Date) =>
      new Intl.DateTimeFormat(locale).format(new Date(value)),
    formatDateTime: (value: string | Date) =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value)),
    formatMonth: (value: Date) =>
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "long",
      }).format(value),
    weekdays: Array.from({ length: 7 }, (_, day) =>
      new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
        new Date(2024, 0, 7 + day),
      ),
    ),
    spots: rawSpots.map((spot) => ({
      ...spot,
      name: t(spot.name),
      subtitle: t(spot.subtitle),
      description: t(spot.description),
    })),
    levels: rawLevels.map((level) => ({
      ...level,
      name: t(level.name),
      hint: t(level.hint),
    })),
  };
}
export type I18n = ReturnType<typeof createI18n>;
