"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAnswerReview } from "../../../lib/assessments/answer-review";
import { requireMember } from "../../../lib/accounts/auth";
import { aggregateHealthScores, healthDefinition, healthScale, personalHealthPath, ncdHealthPrefix, standardHealthCategories } from "../../../lib/assessments/church-health";
import { savePersonalAssessment } from "../../../lib/assessments/personal-assessment";
import type { Locale } from "../../../lib/i18n/locale";
import { spiritualityQuestionId } from "../../../lib/assessments/spirituality";

/** Save the member's health questionnaire with a review snapshot for later access. */
export async function submitPersonalHealth(locale: Locale, formData: FormData) {
  const member = await requireMember();
  const categories = standardHealthCategories(locale);
  const answers: Record<string, number | null> = {};

  for (const [category, group] of categories.entries()) {
    for (const question of group.questions.keys()) {
      const key = spiritualityQuestionId(category, question);
      const value = formData.get(key);
      if (typeof value !== "string" || !/^[1-6]$/.test(value)) redirect(`${personalHealthPath}?incomplete=1`);
      answers[key] = value === "6" ? null : Number(value);
    }
  }

  const scores = Object.fromEntries(aggregateHealthScores([{ answers }], categories, 1)
    .map(({ categoryIndex, score }) => [categoryIndex, score]));
  const attempt = await savePersonalAssessment({
    memberId: member.id,
    instrument: "HEALTH",
    prefix: ncdHealthPrefix,
    definition: healthDefinition,
    answers,
    result: { scores, review: createAnswerReview(locale, categories, healthScale, 1, formData) },
  });
  revalidatePath("/dashboard");
  redirect(`${personalHealthPath}?result=${attempt.id}`);
}
