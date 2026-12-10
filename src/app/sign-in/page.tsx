import { getTranslator } from "../../lib/i18n/request-locale";
import { passwordResetMailConfig } from "../../lib/accounts/password-reset-mail";
import Link from "next/link";
import { PortalForm } from "../../components/forms";

/** Show the sign-in form and acknowledge a completed password reset. */
export default async function SignIn({ searchParams }: { searchParams: Promise<{ passwordReset?: string }> }) {
  const t = await getTranslator();
  const { passwordReset } = await searchParams;
  return <section className="panel auth">
    <h1>{t("Sign in")}</h1>
    <p>{t("Access your congregation’s member portal.")}</p>
    {passwordReset === "1" && <p role="status">{t("Your password has been changed. Sign in with the new password.")}</p>}
    <PortalForm mode="sign-in" />
    {passwordResetMailConfig() && <p><Link href="/forgot-password">{t("Forgot your password?")}</Link></p>}
    <p>{t("Have an invitation?")} <Link href="/register">{t("Create an account")}</Link></p>
  </section>;
}
