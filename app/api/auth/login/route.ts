import { prisma } from "@/src/lib/prisma";
import { verifyPassword } from "@/src/lib/auth/password";
import { loginSchema } from "@/src/lib/auth/validation";
import { createSession, setSessionCookie } from "@/src/lib/auth/session";
import { isSameOrigin } from "@/src/lib/auth/security";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });

  if (!user || user.status !== "ACTIVE") {
    return Response.json({ error: "Email atau password salah" }, { status: 401 });
  }

  const validPassword = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!validPassword) {
    return Response.json({ error: "Email atau password salah" }, { status: 401 });
  }

  if (user.role === "CUSTOMER") {
    return Response.json({ error: "Gunakan login pelanggan" }, { status: 403 });
  }

  const token = await createSession({ sub: user.id, role: user.role, name: user.name });
  await setSessionCookie(token);

  return Response.json({ success: true, redirectTo: "/dashboard" });
}
