import { getLocale } from "../../lib/i18n/request-locale";
import { translator } from "../../lib/i18n/messages";
import Link from "next/link";
import { requireMember } from "../../lib/accounts/auth";
import { assessments, historyPresentation } from "../../lib/assessments/dashboard-catalogue";
import { getPersonalAssessmentHistory } from "../../lib/assessments/personal-assessment";
import { signOut } from "../actions";

/** Gather the signed-in member's available assessments and submitted history in one place. */
export default async function Dashboard() {
  const locale = await getLocale();
  const t = translator(locale);
  const member = await requireMember();
  const history = await getPersonalAssessmentHistory(member.id);
  return <>
    <div className="toolbar"><p>{member.church.name}</p><nav aria-label={t("Account")}>
      {member.role !== "MEMBER" && <Link href="/church-health">{t("Leader dashboard")}</Link>}
      {member.role === "ADMIN" && <Link href="/administration">{t("Administration")}</Link>}
      <form action={signOut}><button className="quiet">{t("Sign out")}</button></form>
    </nav></div>
    <section className="welcome">
      <h1>{t("Welcome, {name}", { name: member.name })}</h1>
      <p>{t("Find your congregation’s assessments and your personal assessment history here.")}</p>
    </section>
    <section aria-labelledby="assessments">
      <h2 id="assessments">{t("Assessments")}</h2>
      <div className="cards">{assessments.map((item) => <article className="panel card" key={item.title}>
        {item.count && <span className="metadata">{t("{count} questions", { count: item.count })}</span>}
        <h3>{t(item.title)}</h3><p>{t(item.description)}</p>
        <Link className="status" href={item.href}>{t("Start assessment")}</Link>
      </article>)}</div>
    </section>
    <section className="history" id="assessment-history" aria-labelledby="assessment-history-heading">
      <h2 id="assessment-history-heading">{t("Assessment history")}</h2>
      <div className="panel">
        {history.length ? <ul className="assessment-history-list" role="list">
          {history.map((entry) => {
            const { title, route } = historyPresentation(entry.version.instrument, entry.versionId);
            const submittedAt = entry.submittedAt;
            return <li key={entry.id}>
              <div>
                <strong>{t(title)}</strong>
                {submittedAt && <time dateTime={submittedAt.toISOString()}>
                  {new Intl.DateTimeFormat(locale, {
                    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
                  }).format(submittedAt)} UTC
                </time>}
              </div>
              {route && <Link href={`${route}?result=${entry.id}`} aria-label={t("View results for {title}", { title: t(title) })}>
                {t("View results")}
              </Link>}
            </li>;
          })}
        </ul> : <p>{t("No completed assessments yet.")}</p>}
      </div>
    </section>
  </>;
}
