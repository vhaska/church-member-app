"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { db } from "../lib/database/db";
import { digest, hashPassword, newToken, validEmail, validToken } from "../lib/accounts/auth";
import { withDatabaseFeedback } from "../lib/database/database-error";
import { passwordResetMailConfig, sendPasswordReset } from "../lib/accounts/password-reset-mail";
import { getLocale } from "../lib/i18n/request-locale";

type ResetState = { error?: string; sent?: boolean };
const invalidLink = "This reset link is invalid or has expired.";
const lifetime = 30 * 60 * 1000;

/** Offer account recovery without revealing whether the submitted email belongs to a member. */
export async function requestPasswordReset(_: ResetState, form: FormData): Promise<ResetState> {
  const config = passwordResetMailConfig();
  if (!config) return { error: "Email password reset is currently unavailable." };
  const value = form.get("email");
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!validEmail(email)) return { error: "Enter a valid email address." };
  const locale = await getLocale();

  // Respond before doing account-dependent work.
  after(async () => {
    try {
      const member = await db.member.findUnique({ where: { email }, select: { id: true, email: true } });
      if (!member) return;
      const now = new Date();
      const [limit] = await db.$queryRaw<{ count: number }[]>`
        INSERT INTO "LoginThrottle" ("key", "count", "expiresAt")
        VALUES (${digest("password-reset:" + email)}, 1, ${new Date(now.getTime() + 2 * lifetime)})
        ON CONFLICT ("key") DO UPDATE SET
          "count" = CASE WHEN "LoginThrottle"."expiresAt" <= ${now} THEN 1 ELSE LEAST("LoginThrottle"."count" + 1, 4) END,
          "expiresAt" = CASE WHEN "LoginThrottle"."expiresAt" <= ${now} THEN EXCLUDED."expiresAt" ELSE "LoginThrottle"."expiresAt" END
        RETURNING "count"
      `;
      if (limit.count > 3) return;
      const token = newToken();
      const tokenDigest = digest(token);
      const reset = { digest: tokenDigest, expiresAt: new Date(Date.now() + lifetime) };
      await db.passwordReset.upsert({
        where: { memberId: member.id }, update: reset, create: { memberId: member.id, ...reset },
      });
      try {
        await sendPasswordReset(config, member.email, token, locale);
      } catch {
        await db.passwordReset.deleteMany({ where: { digest: tokenDigest } });
        console.error("Password reset email could not be sent.");
      }
    } catch {
      console.error("Password reset request could not be processed.");
    }
  });
  return { sent: true };
}

/** Consume the recovery token with the password update and revoke existing sessions. */
export async function completePasswordReset(_: ResetState, form: FormData): Promise<ResetState> {
  return withDatabaseFeedback(async () => {
    const token = form.get("token");
    if (typeof token !== "string" || !validToken(token)) return { error: invalidLink };

    const password = form.get("password");
    if (typeof password !== "string" || password.length < 12 || password.length > 128) {
      return { error: "Use a password of 12 to 128 characters." };
    }
    if (password !== form.get("confirmPassword")) return { error: "The passwords do not match." };

    const tokenDigest = digest(token);
    const reset = await db.passwordReset.findUnique({ where: { digest: tokenDigest }, select: { memberId: true, expiresAt: true } });
    if (!reset || reset.expiresAt <= new Date()) return { error: invalidLink };
    const passwordHash = await hashPassword(password);

    const changed = await db.$transaction(async (tx) => {
      const [member] = await tx.$queryRaw<{ email: string }[]>`
        SELECT "email" FROM "Member" WHERE "id" = ${reset.memberId} FOR UPDATE
      `;
      if (!member) return false;

      const consumed = await tx.passwordReset.deleteMany({
        where: { memberId: reset.memberId, digest: tokenDigest, expiresAt: { gt: new Date() } },
      });
      if (!consumed.count) return false;
      await tx.member.update({ where: { id: reset.memberId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { memberId: reset.memberId } });
      await tx.loginThrottle.deleteMany({ where: { key: digest(member.email) } });
      return true;
    });

    if (!changed) return { error: invalidLink };
    redirect("/sign-in?passwordReset=1");
  });
}
