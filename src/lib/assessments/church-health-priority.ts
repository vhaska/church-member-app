import { churchHealthContent } from "../i18n/church-health-content";
import { standardHealthSections } from "./church-health";
import type { Locale } from "../i18n/locale";

/** Provide localized reflection guidance for the selected health area. */
export function healthPriority(locale: Locale, categoryIndex: number) {
  const section = standardHealthSections[categoryIndex];
  return section ? churchHealthContent(locale, `health.${section}.priority`) : undefined;
}
