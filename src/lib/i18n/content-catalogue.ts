import type { Locale } from "./locale";
import approved from "../../../content/translation-approvals.json";

type Catalogue = Record<string, string>;
type TranslationApprovals = Partial<Record<Exclude<Locale, "en">, Catalogue>>;
const approvals: TranslationApprovals = approved;

/** Resolve localized content with English as the fallback when a translation is unavailable. */
export function createContentCatalogue(
  english: Catalogue,
  reference: Catalogue,
  translations: Record<Exclude<Locale, "en">, Catalogue>,
) {
  return (locale: Locale, key: string): string => {
    const source = english[key];
    if (locale === "en" || source === undefined) return source ?? key;

    const approvedSource = approvals[locale]?.[key] ?? reference[key];
    const translation = translations[locale][key];
    return source === approvedSource && translation?.trim() ? translation : source;
  };
}
