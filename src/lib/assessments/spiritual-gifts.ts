// SPDX-License-Identifier: GPL-2.0-only
// Questionnaire adapted from Spiritual Gifts Survey by Dave Koenig, copyright 2013.
// Source: https://github.com/ndigitals/spiritual-gifts-test/blob/master/spiritual-gifts-survey.php
// The editable questionnaire and its translations live under content/.
// Full license: docs/GPL-2.0.txt

import { giftsContent } from "../i18n/gifts-content";
import type { Locale } from "../i18n/locale";

export const giftsVersionPrefix = "spiritual-gifts-survey-";

const names = [
  "Administration", "Missions", "Discernment", "Evangelism",
  "Exhortation", "Faith", "Giving", "Hospitality", "Knowledge",
  "Leadership", "Mercy", "Prophecy", "Shepherding", "Helps/Service", "Teaching", "Wisdom",
];

export const gifts = {
  title: "Spiritual Gifts Assessment",
  scale: ["Rarely", "Occasionally", "Sometimes", "Frequently", "Often"],
  firstValue: 0,
  source: "https://github.com/ndigitals/spiritual-gifts-test",
  categories: getGiftQuestions("en"),
};

export const giftsQuestionCount = 128;

/** Pair localized gift statements with their stable scoring categories. */
export function getGiftQuestions(locale: Locale) {
  return names.map((name, group) => ({
    name,
    questions: Array.from({ length: 8 }, (_, round) => {
      const number = round * names.length + group + 1;
      return giftsContent(locale, `gifts.item.${String(number).padStart(3, "0")}`);
    }),
  }));
}

/** Look up localized guidance for the gift shown in a member's result. */
export function getGiftGuidance(locale: Locale, name: string) {
  if (!names.includes(name)) return undefined;
  const key = "gifts." + name.toLowerCase().replace("/", "-");
  return {
    title: giftsContent(locale, `${key}.title`),
    explanation: giftsContent(locale, `${key}.explanation`),
    placement: giftsContent(locale, `${key}.placement`),
    steps: [1, 2, 3].map((step) => giftsContent(locale, `${key}.step.${step}`)),
  };
}
