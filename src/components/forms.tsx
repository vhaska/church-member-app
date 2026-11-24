"use client";

import { useTranslator } from "./locale-provider";

import { useActionState } from "react";
import { inviteMember, register, signIn } from "../app/actions";

export function PortalForm({ mode }: { mode: "sign-in" | "register" | "invite" }) {
  const t = useTranslator();
  const action = mode === "invite" ? inviteMember : mode === "register" ? register : signIn;
  const [state, submit, pending] = useActionState(action, {});
  const label = mode === "invite" ? "Create invitation" : mode === "register" ? "Create account" : "Sign in";

  return <form action={submit} className="stack">
    {mode === "register" && <label>{t("Full name")}<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>}
    <label>{t("Email address")}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    {mode === "register" && <label>{t("Invitation code")}<input name="code" required minLength={43} maxLength={43} autoCapitalize="none" spellCheck={false} /></label>}
    {mode !== "invite" && <label>{t("Password")}<input name="password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"}
      required minLength={mode === "register" ? 12 : undefined} maxLength={128} />
      {mode === "register" && <small>{t("Use at least 12 characters.")}</small>}
    </label>}
    {mode === "invite" && <label>{t("Role")}<select name="role"><option value="MEMBER">{t("Member")}</option><option value="LEADER">{t("Ministry leader")}</option></select></label>}
    {state.error && <p role="alert" className="error">{t(state.error)}</p>}
    {state.invitation && <div role="status"><p>{t("Share this invitation code privately. It expires in 48 hours.")}</p>
      <label>{t("Invitation code")}<input readOnly value={state.invitation} onFocus={(event) => event.currentTarget.select()} /></label>
    </div>}
    <button disabled={pending}>{t(pending ? "Please wait…" : label)}</button>
  </form>;
}
