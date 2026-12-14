/**
 * Team roles, shared by the server, the screens and the tests. The owner also
 * pays; admins invite and remove people; members use the tools.
 */
export type Role = "owner" | "admin" | "member";
export type AssignableRole = Exclude<Role, "owner">;

export const roleNames: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

export function canManagePeople(role: Role) {
  return role === "owner" || role === "admin";
}

export function canManageBilling(role: Role) {
  return role === "owner";
}

/** Roles that can be given out. A team keeps the owner who created it. */
export function toAssignableRole(value: unknown): AssignableRole | null {
  return value === "admin" || value === "member" ? value : null;
}
