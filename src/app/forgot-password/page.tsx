import Link from "next/link";
import { getTranslator } from "../../lib/i18n/request-locale";
import { passwordResetMailConfig } from "../../lib/accounts/password-reset-mail";
import { PasswordResetRequestForm } from "../../components/password-reset-form";

/** Show recovery instructions according to mail availability. */
export default async function ForgotPassword() {
  const t = await getTranslator();
  return <section className="panel auth">
    <h1>{t("Reset your password")}</h1>
    {passwordResetMailConfig() ? <PasswordResetRequestForm /> :
      <p>{t("Email password reset is currently unavailable.")}</p>}
    <p><Link href="/sign-in">{t("Sign in")}</Link></p>
  </section>;
}
