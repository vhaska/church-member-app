import Link from "next/link";
import { getTranslator } from "../lib/i18n/request-locale";

/** Give users a localized way back when a resource cannot be shown. */
export default async function NotFound() {
  const t = await getTranslator();
  return <section className="panel auth">
    <h1>{t("Page unavailable")}</h1>
    <Link href="/dashboard">{t("Dashboard")}</Link>
  </section>;
}
