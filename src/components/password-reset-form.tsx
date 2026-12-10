"use client";

import { useActionState, useEffect, useState } from "react";
import { useTranslator } from "./locale-provider";
import { completePasswordReset, requestPasswordReset } from "../app/password-reset-actions";

/** Keep recovery request feedback on the form after submission. */
export function PasswordResetRequestForm() {
  const t = useTranslator();
  const [state, submit, pending] = useActionState(requestPasswordReset, {});
  if (state.sent) {
    return <p role="status">{t("If an account exists for that email, we’ll send you a password reset link.")}</p>;
  }

  return <form className="stack" action={submit}>
    <label>{t("Email address")}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    {state.error && <p className="error" role="alert">{t(state.error)}</p>}
    <button disabled={pending}>{t(pending ? "Please wait…" : "Send reset link")}</button>
  </form>;
}

/** Collect the new password and show the result of token validation and password update. */
export function NewPasswordForm() {
  const t = useTranslator();
  const [state, submit, pending] = useActionState(completePasswordReset, {});
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => setToken(window.location.hash.slice(1)), []);
  if (token !== null && !/^[\w-]{43}$/.test(token)) return <p role="alert">{t("This reset link is invalid or has expired.")}</p>;

  return <form className="stack" action={submit}>
    <input type="hidden" name="token" value={token ?? ""} />
    <label>{t("New password")}<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
    <label>{t("Confirm new password")}<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} /></label>
    {state.error && <p className="error" role="alert">{t(state.error)}</p>}
    <button disabled={pending || token === null}>{t(pending ? "Please wait…" : "Save new password")}</button>
  </form>;
}
