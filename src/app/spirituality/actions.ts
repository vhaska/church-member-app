"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAnswerReview } from "../../lib/assessments/answer-review";
import type { Locale } from "../../lib/i18n/locale";
import { requireMember } from "../../lib/accounts/auth";
import { savePersonalAssessment } from "../../lib/assessments/personal-assessment";
import { spiritualityQuestionId } from "../../lib/assessments/spirituality";

import { getSpiritualityInstrument, spiritualityInstrumentPrefix } from "../../lib/assessments/spirituality-instrument";

/** Validate and score the spirituality submission before opening its saved result. */
export async function submitSpirituality(locale: Locale, formData: FormData) {
  const member = await requireMember();
  const spirituality = getSpiritualityInstrument("en");
  const displayed = getSpiritualityInstrument(locale);
  const answers: Record<string, number> = {};
  const scores: Record<string, number> = {};

  for (const [categoryIndex, category] of spirituality.categories.entries()) {
    let total = 0;
    for (const questionIndex of category.questions.keys()) {
      const id = spiritualityQuestionId(categoryIndex, questionIndex);
      const value = formData.get(id);
      if (typeof value !== "string" || !/^[0-3]$/.test(value)) {
        redirect("/spirituality?incomplete=1");
      }
      answers[id] = Number(value);
      total += answers[id];
    }
    scores[category.id] = total;
  }

  const attempt = await savePersonalAssessment({
    memberId: member.id,
    instrument: "SPIRITUALITY",
    prefix: spiritualityInstrumentPrefix,
    definition: { scale: spirituality.scale, categories: spirituality.categories.map(({ id, name, questions }) => ({ id, name, questions })) },
    answers,
    result: {
      scores, maximum: 21,
      review: createAnswerReview(locale, displayed.categories, displayed.scale, 0, formData, true),
    },
  });
  revalidatePath("/dashboard");
  redirect(`/spirituality?result=${attempt.id}`);
}
