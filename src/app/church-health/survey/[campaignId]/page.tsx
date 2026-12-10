import { translator } from "../../../../lib/i18n/messages";
import { localizedHealthCategories } from "../../../../lib/assessments/church-health-localized";
import { getLocale } from "../../../../lib/i18n/request-locale";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AssessmentForm } from "../../../../components/assessment-form";
import { db } from "../../../../lib/database/db";
import { healthScale, healthTitle, surveyCookieName, validCampaignId } from "../../../../lib/assessments/church-health";
import { submitHealthSurvey } from "../../actions";

/** Resolve the campaign and browser response before showing the anonymous survey flow. */
export default async function HealthSurveyPage({ params, searchParams }: {
  params: Promise<{ campaignId: string }>;
  searchParams: Promise<{ incomplete?: string }>;
}) {
  const locale = await getLocale();
  const t = translator(locale);
  const { campaignId } = await params;
  if (!validCampaignId(campaignId)) notFound();
  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, version: { instrument: "HEALTH" } },
    select: { name: true, opensAt: true, closesAt: true, version: { select: { definition: true } } },
  });
  const categories = localizedHealthCategories(campaign?.version.definition, locale);
  if (!campaign || !categories) notFound();

  const now = new Date();
  if (now < campaign.opensAt || now >= campaign.closesAt) {
    return <><h1>{t(healthTitle)}</h1><p>{t("This survey is closed.")}</p></>;
  }

  const token = (await cookies()).get(surveyCookieName(campaignId))?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) redirect(`/church-health/survey/${campaignId}/start`);
  const digest = createHash("sha256").update(`${campaignId}:${token}`).digest("hex");
  const response = await db.surveyResponse.findUnique({ where: { tokenDigest: digest }, select: { submitted: true } });
  if (response?.submitted) {
    return <><h1>{t(healthTitle)}</h1><p>{t("Thank you. Your anonymous response was submitted.")}</p></>;
  }

  const { incomplete } = await searchParams;
  return <>
    <h1>{t(healthTitle)}</h1>
    <p>{campaign.name}</p>
    <p>{t("Think about your experience over the past three months. Choose the equivalent of “Not applicable” when a statement doesn’t fit. Your answers are anonymous and will be reported as congregation-wide scores.")}</p>
    {incomplete && <p className="error" role="alert">{t("Choose an answer for every statement before submitting.")}</p>}
    <AssessmentForm categories={categories} scale={healthScale}
      action={submitHealthSurvey.bind(null, campaignId)} buttonLabel="Submit anonymous response" />
  </>;
}
