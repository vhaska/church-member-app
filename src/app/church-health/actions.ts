"use server";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "../../lib/database/db";
import { readHealthCategories, surveyCookieName, validCampaignId } from "../../lib/assessments/church-health";
import { spiritualityQuestionId } from "../../lib/assessments/spirituality";

/** Save an anonymous campaign submission against the response tied to the browser. */
export async function submitHealthSurvey(campaignId: string, formData: FormData) {
  if (!validCampaignId(campaignId)) notFound();
  const path = `/church-health/survey/${campaignId}`;
  const token = (await cookies()).get(surveyCookieName(campaignId))?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) redirect(`${path}/start`);

  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, version: { instrument: "HEALTH" } },
    select: { versionId: true, version: { select: { definition: true } } },
  });
  const categories = readHealthCategories(campaign?.version.definition);
  if (!campaign || !categories) notFound();
  const answers: Record<string, number | null> = {};
  for (const [category, group] of categories.entries()) {
    for (const question of group.questions.keys()) {
      const id = spiritualityQuestionId(category, question);
      const value = formData.get(id);
      if (typeof value !== "string" || !/^[1-6]$/.test(value)) redirect(`${path}?incomplete=1`);
      answers[id] = value === "6" ? null : Number(value);
    }
  }

  const digest = createHash("sha256").update(`${campaignId}:${token}`).digest("hex");
  await db.$executeRaw`
    INSERT INTO "SurveyResponse" ("tokenDigest", "campaignId", "answers", "submitted")
    SELECT ${digest}, "id", ${JSON.stringify(answers)}::jsonb, true
    FROM "Campaign"
    WHERE "id" = ${campaignId} AND "versionId" = ${campaign.versionId}
      AND "opensAt" <= CURRENT_TIMESTAMP AND "closesAt" > CURRENT_TIMESTAMP
    ON CONFLICT ("tokenDigest") DO NOTHING
  `;
  redirect(path);
}
