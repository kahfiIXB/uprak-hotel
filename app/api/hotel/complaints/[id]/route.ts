import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { complaintUpdateSchema } from "@/src/lib/hotel/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = complaintUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Status komplain tidak valid" }, { status: 400 });
  const before = await prisma.complaint.findUnique({ where: { id } });
  if (!before) return Response.json({ error: "Komplain tidak ditemukan" }, { status: 404 });
  const updated = await prisma.$transaction(async (tx) => {
    const complaint = await tx.complaint.update({
      where: { id },
      data: {
        status: parsed.data.status,
        resolution: parsed.data.resolution === undefined ? before.resolution : parsed.data.resolution,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: complaint.reservationId,
        action: "UPDATE",
        entityType: "Complaint",
        entityId: id,
        before: JSON.stringify({ status: before.status }),
        after: JSON.stringify({ status: complaint.status }),
      },
    });
    return complaint;
  });
  return Response.json(updated);
}
