import Link from "next/link";
import { notFound } from "next/navigation";
import { translator } from "../../lib/i18n/messages";
import { localizedHealthCategories } from "../../lib/assessments/church-health-localized";
import { healthPriority } from "../../lib/assessments/church-health-priority";
import { getLocale } from "../../lib/i18n/request-locale";
import { requireMember } from "../../lib/accounts/auth";
import { db } from "../../lib/database/db";
import { aggregateHealthScores, healthCategories, minimumHealthResponses, ncdHealthPrefix, readHealthCategories, standardHealthCategories } from "../../lib/assessments/church-health";

/** Make congregation health scores and their available statement details readable together. */
function ScoreChart({ scores, format, detailLabel }: {
  scores: ReturnType<typeof aggregateHealthScores>;
  format: Intl.NumberFormat;
  detailLabel: string;
}) {
  return <ol className="spirituality-chart" role="list">
    {scores.map(({ name, score, questions }) => <li key={name}>
      <div className="spirituality-chart-label"><strong>{name}</strong><span>{format.format(score)} / 5</span></div>
      <div className="spirituality-chart-track" aria-hidden="true">
        <div className="spirituality-chart-bar" style={{ width: `${score / 5 * 100}%` }} />
      </div>
      {questions.length > 0 && <details>
        <summary>{detailLabel}</summary>
        <ul>{questions.map(({ key, question, score: questionScore }) =>
          <li key={key}>{question} · {format.format(questionScore)} / 5</li>)}</ul>
      </details>}
    </li>)}
  </ol>;
}

/** Show authorized leaders congregation aggregates and historical campaign reports. */
export default async function ChurchHealth() {
  const member = await requireMember();
  if (member.role === "MEMBER") notFound();
  const locale = await getLocale();
  const t = translator(locale);
  const now = new Date();
  const numberFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });

  const [submissions, oldCampaigns] = await Promise.all([
    db.$queryRaw<{ versionId: string; answers: unknown }[]>`
      SELECT "versionId", "answers" FROM (
        SELECT DISTINCT ON (a."memberId")
          a."versionId", a."answers"
        FROM "Attempt" a
        JOIN "Member" m ON m."id" = a."memberId"
        WHERE m."churchId" = ${member.churchId}
          AND a."versionId" LIKE ${ncdHealthPrefix + "%"}
          AND a."submittedAt" IS NOT NULL
        ORDER BY a."memberId", a."submittedAt" DESC, a."id" DESC
      ) AS latest
    `,
    db.campaign.findMany({
      where: { churchId: member.churchId, closesAt: { lte: now }, version: { instrument: "HEALTH" } },
      orderBy: { closesAt: "desc" },
      select: {
        id: true, name: true, closesAt: true,
        version: { select: { definition: true } },
        responses: { where: { submitted: true }, select: { answers: true } },
      },
    }),
  ]);

  const versions = await db.instrumentVersion.findMany({
    where: { id: { in: Array.from(new Set(submissions.map(({ versionId }) => versionId))) } },
    select: { definition: true },
  });
  const definitions = versions.map(({ definition }) => readHealthCategories(definition));
  const scores = aggregateHealthScores(submissions, standardHealthCategories(locale)).map((area) => ({
    ...area,
    // The eight areas are stable. Only show an item mean if the actual
    // statement matches across all versions represented in the report.
    questions: area.questions.filter(({ key }) => {
      const questionIndex = Number(key.split("-").at(-1)) - 1;
      const text = healthCategories[area.categoryIndex].questions[questionIndex];
      return definitions.every((definition) => definition?.[area.categoryIndex]?.questions[questionIndex] === text);
    }),
  }));
  const strongest = scores[0];
  const lowest = scores.at(-1);
  const distinguish = lowest && strongest.score > lowest.score;
  const priorities = distinguish ? scores.filter(({ score }) => score === lowest.score).slice(0, 2) : [];

  return <>
    <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
    <h1>{t("Leader dashboard")}</h1>
    <p>{member.church.name}</p>
    <p>{t("The summary uses each member’s latest response to the eight-area questionnaire. An area or question needs at least {count} eligible responses.", { count: minimumHealthResponses })}</p>

    {scores.length ? <section className="panel history">
        <h2>{t("Congregation health results")}</h2>
        {distinguish && <p><strong>{t("Highest-rated area")}</strong> · {strongest.name} ({numberFormat.format(strongest.score)} / 5)</p>}
        {priorities.length > 0 && <>
          <h3>{t("Where to focus next")}</h3>
          <ul>{priorities.map(({ categoryIndex, name, questions }) => <li key={categoryIndex}>
            <strong>{name}</strong>
            {questions[0] && <p>{t("Lowest-rated statement")}: {questions[0].question} ({numberFormat.format(questions[0].score)} / 5)</p>}
            <p>{healthPriority(locale, categoryIndex)}</p>
          </li>)}</ul>
        </>}
        <h3>{t("Scores by area")}</h3>
        <div className="stack">
          <ScoreChart scores={scores} format={numberFormat} detailLabel={t("Question scores, lowest first")} />
        </div>
      </section> : <p>{t("There are not enough eligible responses to show scores yet.")}</p>}

    {oldCampaigns.length > 0 && <section className="history">
      <h2>{t("Earlier anonymous surveys")}</h2>
      {oldCampaigns.map((campaign) => {
        const categories = localizedHealthCategories(campaign.version.definition, locale);
        const scores = categories ? aggregateHealthScores(campaign.responses, categories) : [];
        return <details className="panel" key={campaign.id}>
          <summary>{campaign.name} · {dateFormat.format(campaign.closesAt)}</summary>
          {scores.length ? <ScoreChart scores={scores} format={numberFormat} detailLabel={t("Question scores, lowest first")} />
            : <p>{t("A category needs at least {count} eligible responses before its score can appear.", { count: minimumHealthResponses })}</p>}
        </details>;
      })}
    </section>}
  </>;
}
