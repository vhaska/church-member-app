import { getTranslator } from "../../lib/i18n/request-locale";
import Link from "next/link";
import { PortalForm } from "../../components/forms";

/** Provide the public entry point for creating an account with an invitation. */
export default async function Register() {
  const t = await getTranslator();
  return <section className="panel auth">
    <h1>{t("Create an account")}</h1>
    <p>{t("Use the invitation code and email address provided by your church administrator.")}</p>
    <PortalForm mode="register" />
    <p>{t("Already registered?")} <Link href="/sign-in">{t("Sign in")}</Link></p>
  </section>;
}
