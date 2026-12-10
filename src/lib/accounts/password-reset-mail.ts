import "server-only";

import nodemailer from "nodemailer";
import type { Locale } from "../i18n/locale";
import { translator } from "../i18n/messages";

import { portalMailConfig } from "./portal-mail";

export const passwordResetMailConfig = portalMailConfig;

/** Send a localized recovery link without exposing the reset token in the portal UI. */
export async function sendPasswordReset(
  config: NonNullable<ReturnType<typeof passwordResetMailConfig>>,
  email: string,
  token: string,
  locale: Locale,
) {
  const t = translator(locale);
  const link = new URL("/reset-password", config.origin);
  link.hash = token;
  const transport = nodemailer.createTransport(config.smtp);
  await transport.sendMail({
    from: config.from,
    to: { name: "", address: email },
    subject: t("Reset your Church Member Portal password"),
    text: [
      t("Open this link to choose a new password. It expires in 30 minutes and can only be used once."),
      link.href,
      t("If you did not ask to reset your password, you can ignore this email."),
    ].join("\n\n"),
  });
}
