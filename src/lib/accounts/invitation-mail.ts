import "server-only";

import nodemailer from "nodemailer";
import type { Locale } from "../i18n/locale";
import { translator } from "../i18n/messages";
import type { portalMailConfig } from "./portal-mail";

/** Send the recipient a localized invitation with the code and assigned role. */
export async function sendInvitation(
  config: NonNullable<ReturnType<typeof portalMailConfig>>,
  invitation: { email: string; code: string; church: string; roleLabel: string },
  locale: Locale,
) {
  const t = translator(locale);
  const link = new URL("/register", config.origin);
  // Fragments stay in the recipient's browser and out of server request logs.
  link.hash = new URLSearchParams({ email: invitation.email, code: invitation.code }).toString();
  const result = await nodemailer.createTransport(config.smtp).sendMail({
    from: config.from,
    to: { name: "", address: invitation.email },
    subject: t("Invitation to Church Member Portal"),
    text: [
      t("You have been invited to {church} as {role}.", { church: invitation.church, role: t(invitation.roleLabel) }),
      t("Open this link to register with the invited email address. It expires in 48 hours and can be used once."),
      link.href,
      t("If you were not expecting this invitation, you can ignore this email."),
    ].join("\n\n"),
  });
  if (!result.accepted.length) throw new Error("Invitation recipient was not accepted by SMTP.");
}
