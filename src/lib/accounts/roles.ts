import type { Role } from "@prisma/client";

export const roleLabels = {
  MEMBER: "Member",
  LEADER: "Ministry leader",
  ADMIN: "Administrator",
} satisfies Record<Role, string>;

export function isPortalRole(value: unknown): value is Role {
  return typeof value === "string" && Object.hasOwn(roleLabels, value);
}
