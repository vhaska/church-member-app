"use client";

import { createContext, useContext } from "react";
import type { Locale } from "../lib/i18n/locale";
import { translator } from "../lib/i18n/messages";

const LocaleContext = createContext<Locale>("en");
export const LocaleProvider = LocaleContext.Provider;

/** Share the active locale with client components without passing it through every form. */
export function useLocale() {
  return useContext(LocaleContext);
}

/** Bind client-side form feedback to the same locale as its surrounding page. */
export function useTranslator() {
  return translator(useLocale());
}
