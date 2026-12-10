import { churchHealthContent } from "../i18n/church-health-content";
import type { Locale } from "../i18n/locale";
import { spiritualityQuestionId } from "./spirituality";

export const personalHealthPrefix = "church-health-personal-";
export const personalHealthPath = "/church-health/assessment";
export const ncdHealthPrefix = `${personalHealthPrefix}ncd-`;
const questionsPerArea = 5;
export const healthTitle = "Church Health & Belonging Survey";
export const healthScale = ["Strongly disagree", "Disagree", "Neither", "Agree", "Strongly agree", "Not applicable"];

export const standardHealthSections = [
  "empowering-leadership", "gift-based-ministry", "passionate-spirituality", "effective-structures",
  "inspiring-worship-service", "holistic-small-groups", "need-oriented-evangelism", "loving-relationships",
];
export const healthQuestionCount = standardHealthSections.length * questionsPerArea;

const legacyHealthSections = [
  "welcome-and-belonging", "relationships-and-care", "worship-and-spiritual-growth",
  "leadership-and-trust", "safety-and-respect", "participation-and-accessibility",
  "serving-and-developing-people", "communication-and-coordination", "mission-and-community",
];

/** Build the localized categories for a specified questionnaire structure. */
function healthCategoriesFor(locale: Locale, sections: string[], questionCount: number) {
  return sections.map((section) => ({
    name: churchHealthContent(locale, `health.${section}.title`),
    questions: Array.from({ length: questionCount }, (_, index) =>
      churchHealthContent(locale, `health.${section}.item.${index + 1}`)),
  }));
}

/** Use the current eight-area questionnaire for new personal health attempts. */
export function standardHealthCategories(locale: Locale) {
  return healthCategoriesFor(locale, standardHealthSections, questionsPerArea);
}

/** Keep the historical question structure available for older health data. */
export function legacyHealthCategories(locale: Locale) {
  return healthCategoriesFor(locale, legacyHealthSections, 6);
}

export const healthCategories = standardHealthCategories("en");
export const healthDefinition = { title: healthTitle, categories: healthCategories, scale: healthScale };
/** Keep browser response tokens separate across anonymous campaigns. */
export const surveyCookieName = (campaignId: string) => `health_${campaignId}`;
/** Reject malformed campaign identifiers before looking up records or cookies. */
export const validCampaignId = (id: string) => /^[a-z0-9]{20,32}$/.test(id);

export const minimumHealthResponses = 10;

/** Report health scores only when enough eligible answers support the area or statement. */
export function aggregateHealthScores(responses: { answers: unknown }[], categories = healthCategories, minimum = minimumHealthResponses) {
  return categories.flatMap((category, categoryIndex) => {
    const questionScores = category.questions.map((question, index) => ({
      question,
      key: spiritualityQuestionId(categoryIndex, index),
      sum: 0,
      count: 0,
    }));
    let responseCount = 0;
    let total = 0;
    for (const { answers } of responses) {
      const record = answers as Record<string, unknown> | null;
      let validCount = 0;
      let sum = 0;
      for (const item of questionScores) {
        const rating = record?.[item.key];
        if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) continue;
        item.sum += rating;
        item.count++;
        sum += rating;
        validCount++;
      }
      if (!validCount) continue;
      total += sum / validCount;
      responseCount++;
    }
    if (responseCount < minimum) return [];
    return [{
      categoryIndex,
      name: category.name,
      score: total / responseCount,
      questions: questionScores.filter(({ count }) => count >= minimum)
        .map(({ question, sum, count, key }) => ({ question, key, score: sum / count }))
        .sort((first, second) => first.score - second.score),
    }];
  }).sort((first, second) => second.score - first.score);
}

/** Recover a stored campaign's question structure from its instrument definition. */
export function readHealthCategories(definition: unknown) {
  if (!definition || typeof definition !== "object" || !("categories" in definition)) return null;
  const { categories } = definition;
  if (!Array.isArray(categories) || !categories.length) return null;
  for (const category of categories) {
    if (!category || typeof category.name !== "string" || !Array.isArray(category.questions) ||
      !category.questions.length || category.questions.some((question: unknown) => typeof question !== "string")) return null;
  }
  return categories as typeof healthCategories;
}
