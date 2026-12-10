import { spiritualityContent } from "../../lib/i18n/spirituality-content";
import { AnswerReview } from "../../components/answer-review";
import { AssessmentForm } from "../../components/assessment-form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "../../lib/accounts/auth";
import { db } from "../../lib/database/db";
import { spiritualityVersionId } from "../../lib/assessments/spirituality";
import { getLegacySpiritualityDescription } from "../../lib/assessments/spirituality-descriptions";
import { getSpiritualityInstrument, spiritualityInstrumentPrefix } from "../../lib/assessments/spirituality-instrument";
import { getLocale } from "../../lib/i18n/request-locale";
import { translator } from "../../lib/i18n/messages";
import { submitSpirituality } from "./actions";

type Temperament = ReturnType<typeof getSpiritualityInstrument>["categories"][number];

/** Present the reflection guidance for a scored spirituality temperament. */
function TemperamentProfile({ type, locale }: { type: Temperament; locale: Awaited<ReturnType<typeof getLocale>> }) {
  const t = translator(locale);
  return <>
    <dl className="temperament-details">
      {["character", "examples", "risk", "growth"].map((field) => <div key={field}>
        <dt>{spiritualityContent(locale, `spirituality.profile.label.${field}`)}</dt>
        <dd>{spiritualityContent(locale, `spirituality.profile.${type.id}.${field}`)}</dd>
      </div>)}
    </dl>
    <p><strong>{t("Read the Bible passage and reflect")}</strong></p>
    <p>{type.passage} · {type.question}</p>
  </>;
}

/** Let a member open the spirituality instrument or revisit a saved result they own. */
export default async function SpiritualityPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string | string[]; incomplete?: string }>;
}) {
  const locale = await getLocale();
  const t = translator(locale);
  const instrument = getSpiritualityInstrument(locale);
  const member = await requireMember();
  const { result, incomplete } = await searchParams;

  if (result) {
    if (typeof result !== "string") notFound();
    const attempt = await db.attempt.findFirst({
      where: {
        id: result,
        memberId: member.id,
        OR: [{ versionId: spiritualityVersionId }, { versionId: { startsWith: spiritualityInstrumentPrefix } }],
        submittedAt: { not: null },
      },
      select: { result: true, answers: true, versionId: true, version: { select: { definition: true } } },
    });
    if (!attempt?.result) notFound();
    const { scores, maximum } = attempt.result as { scores: Record<string, number>; maximum: number };
    const rankedScores = Object.entries(scores).sort(([, first], [, second]) => second - first);

    const current = attempt.versionId.startsWith(spiritualityInstrumentPrefix);
    const types = new Map(instrument.categories.map((category) => [category.id, category]));

    return <>
      <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
      <h1>{t("Your spirituality results")}</h1>
      <p>{t("Spiritual preferences are a tool for reflection. They can help you notice patterns in how you connect with God.")}</p>
      {current && <p>{t("The scores describe preferences. Spiritual gifts serve others, and spiritual growth is reflected in love and the fruit of the Spirit.")}</p>}
      <section className="panel" aria-labelledby="spirituality-scores">
        <h2 id="spirituality-scores">{t("Scores by temperament")}</h2>
        <ol className="spirituality-chart" role="list">
          {rankedScores.map(([name, score]) => <li key={name}>
            <div className="spirituality-chart-label">
              <strong>{types.get(name)?.name ?? getLegacySpiritualityDescription(locale, name)?.name ?? name}</strong>
              <span>{score} / {maximum}</span>
            </div>
            {current ? <div className="temperament-profile" aria-hidden="true">
              {Array.from({ length: 21 }, (_, point) =>
                <span key={point} className={point < score ? "filled" : undefined} />)}
            </div> : <div className="spirituality-chart-track" aria-hidden="true">
              <div className="spirituality-chart-bar" style={{ width: `${score / maximum * 100}%` }} />
            </div>}
          </li>)}
        </ol>
      </section>
      <AnswerReview attempt={attempt} locale={locale} firstValue={current ? 0 : 1} sourceOrder={current}
        originalLocale={attempt.versionId === "spirituality-temperaments-v2" ? "cs" : "en"} />
      <section className="history" aria-labelledby="spirituality-types">
        <h2 id="spirituality-types">{t("Your highest-scoring temperaments")}</h2>
        <div className="spirituality-insights">
          {rankedScores.slice(0, 5).map(([name, score], index) => {
            const type = types.get(name);
            if (type) return <article className="panel" key={name}>
              <div className="spirituality-chart-label"><h3>{type.name}</h3><span>{score} / {maximum}</span></div>
              <p>{type.summary}</p>
              <details className="result-detail" open={index === 0}>
                <summary>{t("More about {name}", { name: type.name })}</summary>
                <TemperamentProfile type={type} locale={locale} />
              </details>
            </article>;
            const description = getLegacySpiritualityDescription(locale, name);
            if (!description) return null;
            return <article className="panel" key={name}>
              <h3>{description.name}</h3>
              <p>{description.summary}</p>
              <details>
                <summary>{t("More about {name}", { name: description.name })}</summary>
                <p>{description.detail}</p>
              </details>
            </article>;
          })}
        </div>
      </section>
      {current && <>
        <section className="panel history">
          <h2>{t("Other spiritual temperaments")}</h2>
          <p>{t("Read the passages for your two highest scores, then explore one approach that feels less familiar.")}</p>
          {rankedScores.slice(5).map(([id, score]) => {
            const type = types.get(id);
            return type && <details className="result-detail" key={id}>
              <summary>{type.name} · {score} / {maximum}</summary>
              <TemperamentProfile type={type} locale={locale} />
            </details>;
          })}
          <p>{t("Meditative spirituality emphasises solitude, simplicity and discipline. Contemplative spirituality emphasises quiet, loving communion with God.")}</p>
        </section>
        <section className="history">
          <h2>{t("A guide to reflecting on your results")}</h2>
          <div className="spirituality-insights">
            {["relationship", "differences", "practice", "gifts", "growth", "week", "closing"].map((section) => {
              const copy = (field: string) => spiritualityContent(locale, `spirituality.guide.${section}.${field}`);
              return <article className="panel" key={section}>
                <h3>{copy("title")}</h3>
                <p><strong>{copy("reading")}</strong></p>
                <p>{copy("text")}</p>
                {section !== "closing" && <p>{copy("prompt")}</p>}
              </article>;
            })}
          </div>
        </section>
      </>}
      <nav className="history" aria-label={t("Assessment results")}>
        <Link href="/dashboard#assessment-history">{t("View all saved results")}</Link>
        <Link href="/spirituality">{t("Take the assessment again")}</Link>
      </nav>
    </>;
  }

  return <>
    <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
    <h1>{t("Spirituality Assessment")}</h1>
    <p>{t("For each statement, select the answer that best describes you.")}</p>
    {incomplete && <p className="error" role="alert">{t("Answer every question before submitting.")}</p>}
    <AssessmentForm categories={instrument.categories} scale={instrument.scale} firstValue={0} sourceOrder showValues action={submitSpirituality.bind(null, locale)} />
  </>;
}
