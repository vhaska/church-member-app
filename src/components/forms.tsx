"use client";

import { useActionState, useEffect, useRef } from "react";
import { register, signIn } from "../app/actions";
import { useTranslator } from "./locale-provider";

/** Share account form handling while rendering only the fields needed for the current mode. */
export function PortalForm({ mode }: { mode: "sign-in" | "register" }) {
  const t = useTranslator();
  const isRegistration = mode === "register";
  const [state, submit, pending] = useActionState(isRegistration ? register : signIn, {});
  const emailInput = useRef<HTMLInputElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isRegistration || !emailInput.current || !codeInput.current) return;
    const invitation = new URLSearchParams(window.location.hash.slice(1));
    const code = invitation.get("code");
    const email = invitation.get("email");
    if (!code || !/^[\w-]{43}$/.test(code) || !email || email.length > 254) return;
    emailInput.current.defaultValue = email;
    codeInput.current.defaultValue = code;
  }, [isRegistration]);

  return <form action={submit} className="stack">
    {isRegistration && <label>{t("Full name")}<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>}
    <label>{t("Email address")}<input ref={emailInput} name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    {isRegistration && <label>{t("Invitation code")}<input ref={codeInput} name="code" required minLength={43} maxLength={43} autoCapitalize="none" spellCheck={false} /></label>}
    <label>{t("Password")}<input name="password" type="password" autoComplete={isRegistration ? "new-password" : "current-password"}
      required minLength={isRegistration ? 12 : undefined} maxLength={128} />
      {isRegistration && <small>{t("Use at least 12 characters.")}</small>}
    </label>
    {state.error && <p role="alert" className="error">{t(state.error)}</p>}
    <button disabled={pending}>{t(pending ? "Please wait…" : isRegistration ? "Create account" : "Sign in")}</button>
  </form>;
}
