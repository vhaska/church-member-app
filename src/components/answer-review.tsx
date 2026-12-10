import type { Locale } from "../lib/i18n/locale";
import { translator } from "../lib/i18n/messages";
import { savedAnswers } from "../lib/assessments/answer-review";

/** Render the submitted answers using saved wording when it is available. */
export function AnswerReview({ attempt, locale, firstValue, sourceOrder = false, originalLocale = "en" }: {
  attempt: Parameters<typeof savedAnswers>[0];
  locale: Locale;
  firstValue: number;
  sourceOrder?: boolean;
  originalLocale?: Locale;
}) {
  const review = savedAnswers(attempt, { locale: originalLocale, firstValue, sourceOrder });
  if (!review?.rows.length) return null;
  const t = translator(locale);
  return <section className="panel history" id="saved-answers">
    <details>
      <summary>{t("Your saved answers")}</summary>
      <ol className="saved-answers" lang={review.locale}>
        {review.rows.map(({ id, question, label }) => <li key={id}>
          <div>{question}</div>
          <strong>{label}</strong>
        </li>)}
      </ol>
    </details>
  </section>;
}
