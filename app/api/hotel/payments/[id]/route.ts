import { NextRequest } from "next/server";
import { requireApiRole } from "@/src/lib/api/authorization";
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  await context.params;
  return Response.json(
    { error: "Status pembayaran hanya boleh diperbarui melalui webhook atau status check Midtrans" },
    { status: 405 },
  );
}
