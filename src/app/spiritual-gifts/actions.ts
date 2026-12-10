"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAnswerReview } from "../../lib/assessments/answer-review";
import type { Locale } from "../../lib/i18n/locale";
import { requireMember } from "../../lib/accounts/auth";
import { savePersonalAssessment } from "../../lib/assessments/personal-assessment";
import { gifts, giftsVersionPrefix, getGiftQuestions } from "../../lib/assessments/spiritual-gifts";
import { spiritualityQuestionId } from "../../lib/assessments/spirituality";

/** Validate and score the gift survey before opening its saved result. */
export async function submitGifts(locale: Locale, formData: FormData) {
  const member = await requireMember();
  const answers: Record<string, number> = {};
  const scores: Record<string, number> = {};

  for (const [categoryIndex, category] of gifts.categories.entries()) {
    let total = 0;
    for (const questionIndex of category.questions.keys()) {
      const id = spiritualityQuestionId(categoryIndex, questionIndex);
      const value = formData.get(id);
      if (typeof value !== "string" || !/^[0-4]$/.test(value)) {
        redirect("/spiritual-gifts?incomplete=1");
      }
      answers[id] = Number(value);
      total += answers[id];
    }
    const maximum = category.questions.length * (gifts.scale.length - 1);
    scores[category.name] = Math.floor((total * 100) / maximum);
  }

  const attempt = await savePersonalAssessment({
    memberId: member.id,
    instrument: "GIFTS",
    prefix: giftsVersionPrefix,
    definition: gifts,
    answers,
    result: { scores, review: createAnswerReview(locale, getGiftQuestions(locale), gifts.scale, gifts.firstValue, formData) },
  });
  revalidatePath("/dashboard");
  redirect(`/spiritual-gifts?result=${attempt.id}`);
}
