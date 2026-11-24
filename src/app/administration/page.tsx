import { getTranslator } from "../../lib/i18n/request-locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "../../lib/accounts/auth";
import { PortalForm } from "../../components/forms";

export default async function Administration() {
  const t = await getTranslator();
  const member = await requireMember();
  if (member.role !== "ADMIN") notFound();
  return <>
    <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
    <section className="panel auth">
      <h1>{t("Invite a member")}</h1>
      <p>{t("Create a single-use invitation to {church}.", { church: member.church.name })}</p>
      <PortalForm mode="invite" />
    </section>
  </>;
}
