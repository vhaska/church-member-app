import Link from "next/link";
import { getTranslator } from "../../lib/i18n/request-locale";
import { NewPasswordForm } from "../../components/password-reset-form";

/** Provide the page for completing a password reset from the emailed link. */
export default async function ResetPassword() {
  const t = await getTranslator();
  return <section className="panel auth">
    <h1>{t("Choose a new password")}</h1>
    <NewPasswordForm />
    <p><Link href="/forgot-password">{t("Request another reset link")}</Link></p>
  </section>;
}
