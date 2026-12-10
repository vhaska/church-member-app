import type { Locale } from "../i18n/locale";
import { spiritualityContent } from "../i18n/spirituality-content";

export const spiritualityTitle = "Spirituality Assessment";
export const spiritualityQuestionCount = 70;
export const spiritualityInstrumentPrefix = "spirituality-temperaments-";

const temperaments = [
  "nature", "relational", "intellectual", "praise", "activist",
  "meditative", "serving", "sensory", "contemplative", "traditionalist",
];

/** Build the localized questionnaire and scoring metadata used for a spirituality attempt. */
export function getSpiritualityInstrument(locale: Locale) {
  return {
    scale: Array.from({ length: 4 }, (_, index) => spiritualityContent(locale, `spirituality.scale.${index}`)),
    categories: temperaments.map((id, index) => ({
      id,
      name: spiritualityContent(locale, `spirituality.${id}.name`),
      summary: spiritualityContent(locale, `spirituality.${id}.summary`),
      question: spiritualityContent(locale, `spirituality.${id}.question`),
      passage: spiritualityContent(locale, `spirituality.${id}.passage`),
      questions: Array.from({ length: 7 }, (_, round) => {
        const number = round * temperaments.length + index + 1;
        return spiritualityContent(locale, `spirituality.item.${String(number).padStart(2, "0")}`);
      }),
    })),
  };
}
