import "server-only";

import nodemailer from "nodemailer";
import type { Locale } from "../i18n/locale";
import { translator } from "../i18n/messages";

export function passwordResetMailConfig() {
  const { APP_ORIGIN, SMTP_HOST, SMTP_FROM, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!APP_ORIGIN || !SMTP_HOST || !SMTP_FROM || Boolean(SMTP_USER) !== Boolean(SMTP_PASSWORD)) return null;

  let origin: URL;
  try {
    origin = new URL(APP_ORIGIN);
  } catch {
    return null;
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if ((origin.protocol !== "https:" && !(local && origin.protocol === "http:")) ||
    origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const secure = port === 465;
  const allowPlaintext = process.env.SMTP_LOCAL_TEST === "1" && local &&
    ["localhost", "127.0.0.1", "::1"].includes(SMTP_HOST);
  return {
    origin,
    from: SMTP_FROM,
    smtp: {
      host: SMTP_HOST,
      port,
      secure,
      requireTLS: !secure && !allowPlaintext,
      ignoreTLS: !secure && allowPlaintext,
      auth: SMTP_USER && SMTP_PASSWORD ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      disableFileAccess: true,
      disableUrlAccess: true,
    },
  };
}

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
