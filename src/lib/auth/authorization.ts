import type { Role } from "@prisma/client";
import { redirect } from "next/navigation";
import { getSession } from "./session";

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(allowedRoles: Role[]) {
  const session = await requireSession();
  if (!allowedRoles.includes(session.role)) {
    redirect("/unauthorized");
  }
  return session;
}

export function isInternalRole(role: Role) {
  return role === "ADMIN" || role === "MANAGER" || role === "STAFF";
}
