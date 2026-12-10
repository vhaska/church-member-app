import { AnswerReview } from "../../components/answer-review";
import { getLocale } from "../../lib/i18n/request-locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "../../lib/accounts/auth";
import { db } from "../../lib/database/db";
import { gifts, giftsVersionPrefix, getGiftGuidance, getGiftQuestions } from "../../lib/assessments/spiritual-gifts";
import { translator } from "../../lib/i18n/messages";
import { AssessmentForm } from "../../components/assessment-form";
import { submitGifts } from "./actions";

/** Let a member open the gift survey or revisit a saved result they own. */
export default async function SpiritualGiftsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[]; incomplete?: string }>;
}) {
  const locale = await getLocale();
  const t = translator(locale);
  const member = await requireMember();
  const { result, incomplete } = await searchParams;

  if (result) {
    if (typeof result !== "string") notFound();
    const attempt = await db.attempt.findFirst({
      where: { id: result, memberId: member.id, versionId: { startsWith: giftsVersionPrefix }, submittedAt: { not: null } },
      select: { result: true, answers: true, version: { select: { definition: true } } },
    });
    if (!attempt?.result) notFound();
    const { scores } = attempt.result as { scores: Record<string, number> };
    const rankedScores = Object.entries(scores).sort(([, first], [, second]) => second - first);

    return <>
      <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
      <h1>{t("Your spiritual gifts results")}</h1>
      <p>{t("Start with your highest scores and discuss a trial serving role with the ministry leader.")}</p>
      <section className="panel" aria-labelledby="gift-scores">
        <h2 id="gift-scores">{t("Scores by gift")}</h2>
        <ol className="spirituality-chart" role="list">
          {rankedScores.map(([name, score]) => <li key={name}>
            <div className="spirituality-chart-label">
              <strong>{getGiftGuidance(locale, name)?.title ?? name}</strong>
              <span>{score}%</span>
            </div>
            <div className="spirituality-chart-track" aria-hidden="true">
              <div className="spirituality-chart-bar" style={{ width: `${score}%` }} />
            </div>
          </li>)}
        </ol>
      </section>
      <AnswerReview attempt={attempt} locale={locale} firstValue={gifts.firstValue} />
      <section className="panel history">
        <h2>{t("Making sense of your gift scores")}</h2>
        <p>{t("Each percentage reflects your answers to eight statements. Similar scores can point to several areas worth exploring together.")}</p>
        <p>{t("Read 1 Corinthians 12:4–7 and 1 Peter 4:10–11. Think about who benefits when you serve, and ask someone who has served with you what they have noticed.")}</p>
      </section>
      <section className="history" aria-labelledby="gift-next-steps">
        <h2 id="gift-next-steps">{t("Your first areas to explore")}</h2>
        <div className="spirituality-insights">
          {rankedScores.map(([name], index) => {
            const guidance = getGiftGuidance(locale, name);
            if (!guidance) return null;
            const isTopGift = index < 3;
            return <article className="panel" key={name}>
              {isTopGift ? <>
                <h3>{guidance.title}</h3>
                <p>{guidance.explanation}</p>
                <p><strong>{t("Where to serve")}</strong> · {guidance.placement}</p>
                <details open>
                  <summary>{t("Three next steps")}</summary>
                  <ol>{guidance.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                </details>
              </> : <details>
                <summary>{guidance.title} · {guidance.placement}</summary>
                <p>{guidance.explanation}</p>
                <ol>{guidance.steps.map((step) => <li key={step}>{step}</li>)}</ol>
              </details>}
            </article>;
          })}
        </div>
      </section>
      <nav className="history" aria-label={t("Assessment results")}>
        <Link href="/dashboard#assessment-history">{t("View all saved results")}</Link>
        <Link href="/spiritual-gifts">{t("Take the assessment again")}</Link>
      </nav>
    </>;
  }

  return <>
    <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
    <h1>{t(gifts.title)}</h1>
    <p>{t("Choose how often each statement reflects your experience.")}</p>
    {incomplete && <p className="error" role="alert">{t("Answer every question before submitting.")}</p>}
    <AssessmentForm categories={getGiftQuestions(locale)} scale={gifts.scale} firstValue={gifts.firstValue} action={submitGifts.bind(null, locale)} />
    <p><small>{t("Adapted from Dave Koenig’s")} <a href={gifts.source}>Spiritual Gifts Survey</a> (GPLv2).</small></p>
  </>;
}
