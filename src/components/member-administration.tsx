"use client";

import type { Role } from "@prisma/client";
import { useActionState } from "react";
import { changeMemberRole, inviteMember } from "../app/administration/actions";
import { roleLabels } from "../lib/accounts/roles";
import { useTranslator } from "./locale-provider";

/** Use one set of translated role choices in invitation and membership forms. */
function RoleSelect({ value }: { value: Role }) {
  const t = useTranslator();
  return <label>{t("Role")}
    <select name="role" defaultValue={value}>
      {Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{t(label)}</option>)}
    </select>
  </label>;
}

/** Guide the administrator through email delivery or private sharing of an invitation code. */
export function InvitationForm({ emailEnabled }: { emailEnabled: boolean }) {
  const t = useTranslator();
  const [state, submit, pending] = useActionState(inviteMember, {});
  return <form action={submit} className="stack">
    <label>{t("Email address")}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    <RoleSelect value="MEMBER" />
    {state.error && <p role="alert" className="error">{t(state.error)}</p>}
    {state.sentTo && <p role="status">{t("Invitation sent to {email}.", { email: state.sentTo })}</p>}
    {state.invitation && <div role="status">
      <p>{t(state.notice ?? "Share this invitation code privately. It expires in 48 hours.")}</p>
      <label>{t("Invitation code")}<input readOnly value={state.invitation} onFocus={(event) => event.currentTarget.select()} /></label>
    </div>}
    <button disabled={pending}>{t(pending ? "Please wait…" : emailEnabled ? "Send invitation" : "Create invitation")}</button>
  </form>;
}

/** Show save feedback beside the member whose role is being changed. */
export function MemberRoleForm({ id, role }: { id: string; role: Role }) {
  const t = useTranslator();
  const [state, submit, pending] = useActionState(changeMemberRole, {});
  return <form action={submit} className="stack">
    <input type="hidden" name="memberId" value={id} />
    <RoleSelect key={role} value={role} />
    <button disabled={pending}>{t(pending ? "Please wait…" : "Save role")}</button>
    {state.error && <p role="alert" className="error">{t(state.error)}</p>}
    {state.saved && <p role="status">{t("Role updated.")}</p>}
  </form>;
}
