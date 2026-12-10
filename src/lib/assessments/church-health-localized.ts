import type { Locale } from "../i18n/locale";
import { legacyHealthCategories, readHealthCategories } from "./church-health";

/** Use localized standard questions where applicable while preserving saved campaign content. */
export function localizedHealthCategories(definition: unknown, locale: Locale) {
  const categories = readHealthCategories(definition);
  if (!categories || locale === "en") return categories;
  if (typeof definition === "object" && definition && "localizations" in definition) {
    const saved = definition.localizations as Partial<Record<Locale, unknown>>;
    return readHealthCategories({ categories: saved?.[locale] }) ?? categories;
  }

  // Existing standard campaigns predate translation snapshots. Only translate
  // when the source still matches their frozen questionnaire.
  const original = legacyHealthCategories("en");
  const isStandard = categories.length === original.length && categories.every((category, index) => {
    const reference = original[index];
    return category.name === reference.name && category.questions.length === reference.questions.length
      && category.questions.every((question, item) => question === reference.questions[item]);
  });
  return isStandard ? legacyHealthCategories(locale) : categories;
}
