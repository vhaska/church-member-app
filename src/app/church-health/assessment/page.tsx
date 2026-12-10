import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerReview } from "../../../components/answer-review";
import { AssessmentForm } from "../../../components/assessment-form";
import { requireMember } from "../../../lib/accounts/auth";
import { db } from "../../../lib/database/db";
import { healthScale, healthTitle, personalHealthPath, personalHealthPrefix, ncdHealthPrefix, readHealthCategories, standardHealthCategories } from "../../../lib/assessments/church-health";
import { healthPriority } from "../../../lib/assessments/church-health-priority";
import { translator } from "../../../lib/i18n/messages";
import { getLocale } from "../../../lib/i18n/request-locale";
import { submitPersonalHealth } from "./actions";

/** Let a member submit the standard health questionnaire or view a saved personal result. */
export default async function HealthAssessment({ searchParams }: {
  searchParams: Promise<{ result?: string | string[]; incomplete?: string }>;
}) {
  const member = await requireMember();
  const locale = await getLocale();
  const t = translator(locale);
  const categories = standardHealthCategories(locale);
  const { result, incomplete } = await searchParams;

  if (result) {
    if (typeof result !== "string") notFound();
    const attempt = await db.attempt.findFirst({
      where: { id: result, memberId: member.id, versionId: { startsWith: personalHealthPrefix }, submittedAt: { not: null } },
      select: { answers: true, result: true, versionId: true, version: { select: { definition: true } } },
    });
    if (!attempt?.result) notFound();
    const { scores, review } = attempt.result as { scores: Record<string, number>; review?: unknown };
    const savedCategories = readHealthCategories(review) ?? readHealthCategories(attempt.version.definition);
    if (!savedCategories) notFound();
    const ranked = Object.entries(scores).sort(([, first], [, second]) => second - first);
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
    const strongest = ranked[0];
    const lowest = ranked.at(-1);
    const distinct = strongest && lowest && strongest[1] !== lowest[1];

    return <>
      <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
      <h1>{t("Your church health results")}</h1>
      <p>{t("These scores reflect your own experience of the congregation.")}</p>
      {ranked.length ? <>
        <section className="panel history">
          <h2>{t("Scores by area")}</h2>
          <ol className="spirituality-chart" role="list">
            {ranked.map(([index, score]) => <li key={index}>
              <div className="spirituality-chart-label"><strong>{savedCategories[Number(index)].name}</strong><span>{format.format(score)} / 5</span></div>
              <div className="spirituality-chart-track" aria-hidden="true">
                <div className="spirituality-chart-bar" style={{ width: `${score / 5 * 100}%` }} />
              </div>
            </li>)}
          </ol>
        </section>
        {distinct && <section className="panel history">
          <h2>{t("What to discuss")}</h2>
          <p>{t("You rated {strength} highest and {priority} lowest.", {
            strength: savedCategories[Number(strongest[0])].name, priority: savedCategories[Number(lowest[0])].name,
          })}</p>
          {attempt.versionId.startsWith(ncdHealthPrefix) && <p>{healthPriority(locale, Number(lowest[0]))}</p>}
        </section>}
      </> : <p>{t("No area could be scored because all answers were marked not applicable.")}</p>}
      <AnswerReview attempt={attempt} locale={locale} firstValue={1} />
      <nav className="history" aria-label={t("Assessment results")}>
        <Link href="/dashboard#assessment-history">{t("View all saved results")}</Link>
        <Link href={personalHealthPath}>{t("Take the assessment again")}</Link>
      </nav>
    </>;
  }

  return <>
    <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
    <h1>{t(healthTitle)}</h1>
    <p>{t("This questionnaire follows the eight Natural Church Development areas. The statements are written for this portal.")}</p>
    <p>{t("Think about your experience in this congregation over the last three months.")}</p>
    <p>{t("Your answers are saved to your account. Leaders see only combined scores across the congregation.")}</p>
    {incomplete && <p className="error" role="alert">{t("Answer every question before submitting.")}</p>}
    <AssessmentForm categories={categories} scale={healthScale} action={submitPersonalHealth.bind(null, locale)} />
  </>;
}
