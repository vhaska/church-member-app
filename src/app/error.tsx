"use client";

import { useTranslator } from "../components/locale-provider";

export default function PortalError({ reset }: { reset: () => void }) {
  const t = useTranslator();
  return <section className="panel auth" role="alert">
    <h1>{t("Portal temporarily unavailable")}</h1>
    <p>{t("Try again in a moment. If the problem continues, contact your church administrator.")}</p>
    <button onClick={reset}>{t("Try again")}</button>
  </section>;
}
