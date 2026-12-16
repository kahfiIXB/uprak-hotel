import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { housekeepingSchema } from "@/src/lib/hotel/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = housekeepingSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const task = await prisma.$transaction(async (tx) => {
    const before = await tx.housekeeping.findUnique({ where: { id } });
    if (!before) throw new Error("Tugas housekeeping tidak ditemukan");
    const updated = await tx.housekeeping.update({
      where: { id },
      data: {
        ...parsed.data,
        startedAt: parsed.data.status === "IN_PROGRESS" ? before.startedAt ?? new Date() : before.startedAt,
        completedAt: parsed.data.status === "CLEAN" || parsed.data.status === "INSPECTED" ? new Date() : before.completedAt,
      },
    });
    if (parsed.data.roomId || parsed.data.status) {
      await tx.room.update({
        where: { id: parsed.data.roomId ?? before.roomId },
        data: { status: parsed.data.status === "CLEAN" || parsed.data.status === "INSPECTED" ? "AVAILABLE" : "CLEANING" },
      });
    }
    return updated;
  });
  return Response.json(task);
}
