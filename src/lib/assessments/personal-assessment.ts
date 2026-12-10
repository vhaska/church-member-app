import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "../database/db";

/** Reuse identical definitions and serialize new version numbering before saving a submitted attempt. */
export async function savePersonalAssessment({
  memberId, instrument, prefix, definition, answers, result,
}: {
  memberId: string;
  instrument: "SPIRITUALITY" | "GIFTS" | "HEALTH";
  prefix: string;
  definition: Prisma.InputJsonObject;
  answers: Record<string, number | null>;
  result: Prisma.InputJsonObject;
}) {
  const hash = createHash("sha256").update(JSON.stringify(definition)).digest("hex");
  const versionId = prefix + hash;
  return db.$transaction(async (tx) => {
    let version = await tx.instrumentVersion.findUnique({ where: { id: versionId }, select: { id: true } });
    if (!version) {
      const lock = instrument === "SPIRITUALITY" ? 2 : instrument === "GIFTS" ? 3 : 1;
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(27164, ${lock}::int)`;
      version = await tx.instrumentVersion.findUnique({ where: { id: versionId }, select: { id: true } });
      if (!version) {
        const latest = await tx.instrumentVersion.aggregate({ where: { instrument }, _max: { version: true } });
        version = await tx.instrumentVersion.create({
          data: { id: versionId, instrument, version: (latest._max.version ?? 0) + 1, definition, publishedAt: new Date() },
          select: { id: true },
        });
      }
    }

    return tx.attempt.create({
      data: { memberId, versionId: version.id, answers, result, submittedAt: new Date() },
      select: { id: true },
    });
  });
}

/** List the member's submitted assessments in stable reverse chronological order for the dashboard. */
export function getPersonalAssessmentHistory(memberId: string) {
  return db.attempt.findMany({
    where: { memberId: memberId, submittedAt: { not: null }, version: { instrument: { in: ["SPIRITUALITY", "GIFTS", "HEALTH"] } } },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    select: { id: true, submittedAt: true, versionId: true, version: { select: { instrument: true } } },
  });
}
