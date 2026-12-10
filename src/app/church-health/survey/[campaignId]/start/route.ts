import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../../lib/database/db";
import { surveyCookieName, validCampaignId } from "../../../../../lib/assessments/church-health";

/** Start an anonymous campaign response and associate it with the browser before displaying questions. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  if (!validCampaignId(campaignId)) return new NextResponse(null, { status: 404 });
  const path = `/church-health/survey/${campaignId}`;
  const response = NextResponse.redirect(new URL(path, request.url));
  const now = new Date();
  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, version: { instrument: "HEALTH" }, opensAt: { lte: now }, closesAt: { gt: now } },
    select: { closesAt: true },
  });
  const cookieName = surveyCookieName(campaignId);
  if (campaign && !/^[a-f0-9]{64}$/.test(request.cookies.get(cookieName)?.value ?? "")) {
    response.cookies.set(cookieName, randomBytes(32).toString("hex"), {
      path, httpOnly: true, sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      expires: campaign.closesAt,
    });
  }
  return response;
}
