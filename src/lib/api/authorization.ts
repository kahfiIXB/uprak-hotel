import type { Role } from "@prisma/client";
import { getSession } from "@/src/lib/auth/session";

export async function requireApiRole(allowedRoles: Role[]) {
  const session = await getSession();
  if (!session) {
    return { ok: false as const, status: 401, error: "Sesi tidak ditemukan" };
  }
  if (!allowedRoles.includes(session.role)) {
    return { ok: false as const, status: 403, error: "Akses ditolak" };
  }
  return { ok: true as const, session };
}
