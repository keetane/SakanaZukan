import { createContext, useContext } from "react";
import { createI18n } from "./core";
export const I18nContext = createContext(createI18n("ja"));
export function useI18n() {
  return useContext(I18nContext);
}
