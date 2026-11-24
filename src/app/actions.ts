"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { db } from "../lib/database/db";
import { withDatabaseFeedback } from "../lib/database/database-error";
import { clearSession, createSession, digest, hashPassword, newToken, requireMember, validEmail, validToken, verifyPassword } from "../lib/accounts/auth";

type FormState = { error?: string; invitation?: string };
const field = (form: FormData, key: string) => String(form.get(key) ?? "");
const emailField = (form: FormData) => field(form, "email").trim().toLowerCase();

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  return withDatabaseFeedback(() => signInWithDatabase(form));
}

async function signInWithDatabase(form: FormData): Promise<FormState> {
  const email = emailField(form);
  const password = field(form, "password");
  const error = "Sign-in failed. Check your details or try again later.";
  if (!validEmail(email) || !password || password.length > 128) return { error };
  const now = new Date();
  const until = new Date(now.getTime() + 15 * 60 * 1000);
  const [limit] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "LoginThrottle" ("key", "count", "expiresAt")
    VALUES (${digest(email)}, 1, ${until})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "LoginThrottle"."expiresAt" <= ${now} THEN 1 ELSE LEAST("LoginThrottle"."count" + 1, 9) END,
      "expiresAt" = CASE WHEN "LoginThrottle"."expiresAt" <= ${now} THEN ${until} ELSE "LoginThrottle"."expiresAt" END
    RETURNING "count"`;
  if (limit.count > 8) return { error };
  const member = await db.member.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  if (!(await verifyPassword(password, member?.passwordHash)) || !member) return { error };
  if (!await createSession(member.id, member.passwordHash)) return { error };
  redirect("/dashboard");
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  return withDatabaseFeedback(() => registerWithDatabase(form));
}

async function registerWithDatabase(form: FormData): Promise<FormState> {
  const name = field(form, "name").trim();
  const email = emailField(form);
  const code = field(form, "code").trim();
  const password = field(form, "password");
  if (name.length < 2 || name.length > 100 || !validEmail(email) || !validToken(code) || password.length < 12 || password.length > 128) {
    return { error: "Enter a name, valid email, invitation code and password of 12 to 128 characters." };
  }
  const where = { digest: digest(code), email, expiresAt: { gt: new Date() } };
  const invite = await db.invitation.findUnique({ where });
  if (!invite) return { error: "This invitation is invalid or has expired." };
  const passwordHash = await hashPassword(password);
  try {
    const member = await db.$transaction(async (tx) => {
      await tx.invitation.delete({ where: { ...where, expiresAt: { gt: new Date() } } });
      return tx.member.create({ data: { name, email, passwordHash, churchId: invite.churchId, role: invite.role } });
    });
    await createSession(member.id);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2025"].includes(error.code)) {
      return { error: "This invitation can no longer be used." };
    }
    throw error;
  }
  redirect("/dashboard");
}

export async function inviteMember(_: FormState, form: FormData): Promise<FormState> {
  return withDatabaseFeedback(() => inviteMemberWithDatabase(form));
}

async function inviteMemberWithDatabase(form: FormData): Promise<FormState> {
  const actor = await requireMember();
  if (actor.role !== "ADMIN") return { error: "Administrator access is required." };
  const email = emailField(form);
  const role = field(form, "role");
  if (!validEmail(email) || (role !== "MEMBER" && role !== "LEADER")) {
    return { error: "Enter a valid email and choose a role." };
  }
  const invitation = newToken();
  await db.invitation.create({
    data: { digest: digest(invitation), email, role, churchId: actor.churchId, expiresAt: new Date(Date.now() + 48 * 3600_000) },
  });
  return { invitation };
}

export async function signOut() {
  await clearSession();
  redirect("/sign-in");
}
