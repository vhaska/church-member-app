"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { digest, newToken, requireMember, validEmail } from "../../lib/accounts/auth";
import { sendInvitation } from "../../lib/accounts/invitation-mail";
import { portalMailConfig } from "../../lib/accounts/portal-mail";
import { isPortalRole, roleLabels } from "../../lib/accounts/roles";
import { db } from "../../lib/database/db";
import { withDatabaseFeedback } from "../../lib/database/database-error";
import { getLocale } from "../../lib/i18n/request-locale";

type InvitationState = { error?: string; invitation?: string; sentTo?: string; notice?: string };
type RoleState = { error?: string; saved?: boolean };
const accessRequired = { error: "Administrator access is required." };

/** Serialize membership changes within the congregation and recheck the caller under the lock. */
async function canManageMembers(tx: Prisma.TransactionClient, actor: { id: string; churchId: string }) {
  await tx.$queryRaw`SELECT id FROM "Church" WHERE id = ${actor.churchId} FOR UPDATE`;
  return Boolean(await tx.member.findFirst({
    where: { id: actor.id, churchId: actor.churchId, role: "ADMIN" },
    select: { id: true },
  }));
}

/** Replace outstanding invitations for the recipient and return a private sharing code if email fails. */
export async function inviteMember(_: InvitationState, form: FormData): Promise<InvitationState> {
  return withDatabaseFeedback(async () => {
    const actor = await requireMember();
    if (actor.role !== "ADMIN") return accessRequired;
    const value = form.get("email");
    const email = typeof value === "string" ? value.trim().toLowerCase() : "";
    const role = form.get("role");
    if (!validEmail(email) || !isPortalRole(role)) return { error: "Enter a valid email and choose a role." };

    const code = newToken();
    const issued = await db.$transaction(async (tx) => {
      if (!await canManageMembers(tx, actor)) return accessRequired;
      if (await tx.member.findFirst({ where: { churchId: actor.churchId, email }, select: { id: true } })) {
        return { error: "This account already exists. Change its role in the member list." };
      }
      const recipient = { churchId: actor.churchId, email };
      await tx.invitation.deleteMany({ where: recipient });
      await tx.invitation.create({
        data: { ...recipient, digest: digest(code), role, expiresAt: new Date(Date.now() + 48 * 3600_000) },
      });
      return null;
    });
    if (issued) return issued;

    const config = portalMailConfig();
    if (!config) return { invitation: code, notice: "Email delivery is unavailable. Share the code privately." };

    try {
      await sendInvitation(config, { email, code, church: actor.church.name, roleLabel: roleLabels[role] }, await getLocale());
      return { sentTo: email };
    } catch {
      console.error("Invitation email could not be sent.");
      return { invitation: code, notice: "The email could not be sent. Share the code privately." };
    }
  });
}

/** Restrict role changes to the caller's congregation and prevent admins from changing their own role. */
export async function changeMemberRole(_: RoleState, form: FormData): Promise<RoleState> {
  return withDatabaseFeedback(async () => {
    const actor = await requireMember();
    if (actor.role !== "ADMIN") return accessRequired;
    const id = form.get("memberId");
    const role = form.get("role");
    if (typeof id !== "string" || !id || id.length > 64 || !isPortalRole(role)) return { error: "Choose a member and role." };
    if (id === actor.id) return { error: "You cannot change your own role." };

    const result = await db.$transaction<RoleState>(async (tx) => {
      if (!await canManageMembers(tx, actor)) return accessRequired;
      const { count } = await tx.member.updateMany({ where: { id, churchId: actor.churchId }, data: { role } });
      return count ? { saved: true } : { error: "This member could not be found." };
    });
    if (result.saved) revalidatePath("/administration");
    return result;
  });
}
