import { spiritualityContent } from "../i18n/spirituality-content";
import type { Locale } from "../i18n/locale";

// These names are the category keys stored by the original assessment.
const names = new Set([
  "Prayer and stillness", "Scripture and study", "Worship and gratitude",
  "Creation and wonder", "Community and fellowship", "Service and compassion",
  "Justice and reconciliation", "Tradition and rhythms", "Creativity and expression",
  "Simplicity and discipline",
]);

/** Keep reflection guidance available when viewing older spirituality results. */
export function getLegacySpiritualityDescription(locale: Locale, name: string) {
  if (!names.has(name)) return undefined;
  const key = "legacy-spirituality." + name.toLowerCase().replaceAll(" ", "-");
  return {
    name: spiritualityContent(locale, `${key}.name`),
    summary: spiritualityContent(locale, `${key}.summary`),
    detail: spiritualityContent(locale, `${key}.detail`),
  };
}
