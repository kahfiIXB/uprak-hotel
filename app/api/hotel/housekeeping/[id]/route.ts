import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { housekeepingSchema } from "@/src/lib/hotel/validators";
import { isSameOrigin } from "@/src/lib/auth/security";

const housekeepingTransitions = {
  PENDING: ["IN_PROGRESS"],
  IN_PROGRESS: ["CLEAN"],
  CLEAN: ["INSPECTED"],
  INSPECTED: [],
} as const;

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = housekeepingSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  if (parsed.data.roomId !== undefined) {
    return Response.json({ error: "Kamar tidak dapat dipindahkan dari tugas yang sudah dibuat" }, { status: 400 });
  }
  if (Object.keys(parsed.data).length === 0) {
    return Response.json({ error: "Tidak ada perubahan yang dikirim" }, { status: 400 });
  }
  try {
    const task = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM Housekeeping WHERE id = ${id} FOR UPDATE`);
      const before = await tx.housekeeping.findUnique({ where: { id } });
      if (!before) return null;
      const allowedStatuses: readonly string[] = housekeepingTransitions[before.status];
      if (
        parsed.data.status
        && parsed.data.status !== before.status
        && !allowedStatuses.includes(parsed.data.status)
      ) {
        throw new Error("Transisi status housekeeping tidak valid");
      }
      const updated = await tx.housekeeping.update({
        where: { id },
        data: {
          notes: parsed.data.notes,
          assignedTo: parsed.data.assignedTo,
          status: parsed.data.status,
          startedAt: parsed.data.status === "IN_PROGRESS" ? before.startedAt ?? new Date() : before.startedAt,
          completedAt: parsed.data.status === "CLEAN" || parsed.data.status === "INSPECTED" ? new Date() : before.completedAt,
        },
      });
      if (parsed.data.status) {
        const openTasks = await tx.housekeeping.count({
          where: {
            roomId: before.roomId,
            id: { not: before.id },
            status: { in: ["PENDING", "IN_PROGRESS"] },
          },
        });
        if (parsed.data.status === "CLEAN" || parsed.data.status === "INSPECTED") {
          if (openTasks === 0) {
            const activeStay = await tx.reservation.findFirst({
              where: {
                roomId: before.roomId,
                status: "CHECKED_IN",
                checkIn: { lte: new Date() },
                checkOut: { gt: new Date() },
              },
              select: { id: true },
            });
            if (!activeStay) {
              await tx.room.updateMany({
                where: { id: before.roomId, status: "CLEANING" },
                data: { status: "AVAILABLE" },
              });
            }
          }
        } else {
          await tx.room.updateMany({
            where: { id: before.roomId, status: { in: ["AVAILABLE", "CLEANING"] } },
            data: { status: "CLEANING" },
          });
        }
      }
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          action: "UPDATE",
          entityType: "Housekeeping",
          entityId: updated.id,
          before: JSON.stringify({ status: before.status }),
          after: JSON.stringify({ status: updated.status }),
        },
      });
      return updated;
    }, { isolationLevel: "Serializable" });
    if (!task) return Response.json({ error: "Tugas housekeeping tidak ditemukan" }, { status: 404 });
    return Response.json(task);
  } catch (error) {
    if (error instanceof Error && error.message === "Transisi status housekeeping tidak valid") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
