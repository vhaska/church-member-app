"use client";

import { createContext, useContext } from "react";
import type { Locale } from "../lib/i18n/locale";
import { translator } from "../lib/i18n/messages";

const LocaleContext = createContext<Locale>("en");
export const LocaleProvider = LocaleContext.Provider;

export function useLocale() {
  return useContext(LocaleContext);
}

export function useTranslator() {
  return translator(useLocale());
}
