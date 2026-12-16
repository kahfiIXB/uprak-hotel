import { clearSessionCookie } from "@/src/lib/auth/session";
import { isSameOrigin } from "@/src/lib/auth/security";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }
  await clearSessionCookie();
  return Response.json({ success: true });
}
