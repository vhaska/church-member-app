import Link from "next/link";
import { notFound } from "next/navigation";
import { InvitationForm, MemberRoleForm } from "../../components/member-administration";
import { requireMember } from "../../lib/accounts/auth";
import { portalMailConfig } from "../../lib/accounts/portal-mail";
import { roleLabels } from "../../lib/accounts/roles";
import { db } from "../../lib/database/db";
import { getTranslator } from "../../lib/i18n/request-locale";

/** Limit membership management to administrators and load the members they can manage. */
export default async function Administration() {
  const actor = await requireMember();
  if (actor.role !== "ADMIN") notFound();

  const t = await getTranslator();
  const emailEnabled = Boolean(portalMailConfig());
  const members = await db.member.findMany({
    where: { churchId: actor.churchId },
    orderBy: [{ name: "asc" }, { email: "asc" }],
    select: { id: true, name: true, email: true, role: true },
  });

  return <>
    <p><Link href="/dashboard">{t("Dashboard")}</Link></p>
    <h1>{t("Administration")}</h1>
    <section className="panel auth" aria-labelledby="invitation-heading">
      <h2 id="invitation-heading">{t("Invite a member")}</h2>
      <p>{t("Create a single-use invitation to {church}.", { church: actor.church.name })}</p>
      {!emailEnabled && <p>{t("Email delivery is unavailable. You can create a code to share privately.")}</p>}
      <InvitationForm emailEnabled={emailEnabled} />
    </section>
    <section aria-labelledby="members-heading">
      <h2 id="members-heading">{t("Members and roles")}</h2>
      <div className="cards">
        {members.map(({ id, name, email, role }) => <article key={id} className="panel card">
          <h3>{name}</h3>
          <p className="member-email">{email}</p>
          <p>{t(roleLabels[role])}</p>
          {id !== actor.id && <MemberRoleForm id={id} role={role} />}
        </article>)}
      </div>
    </section>
  </>;
}
