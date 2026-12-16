import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { housekeepingSchema } from "@/src/lib/hotel/validators";
import { isSameOrigin } from "@/src/lib/auth/security";

class HousekeepingRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function GET() {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  return Response.json(await prisma.housekeeping.findMany({
    include: { room: { include: { roomType: true } } },
    orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const parsed = housekeepingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  if (parsed.data.status !== "PENDING") {
    return Response.json({ error: "Tugas baru harus dimulai dengan status menunggu" }, { status: 400 });
  }
  try {
    const task = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({ where: { id: parsed.data.roomId } });
      if (!room) throw new HousekeepingRequestError("Kamar tidak ditemukan", 404);
      if (!["AVAILABLE", "CLEANING"].includes(room.status)) {
        throw new HousekeepingRequestError("Housekeeping hanya dapat dimulai untuk kamar yang tidak sedang ditempati atau dalam maintenance", 409);
      }
      const activeTask = await tx.housekeeping.findFirst({
        where: { roomId: room.id, status: { in: ["PENDING", "IN_PROGRESS"] } },
        select: { id: true },
      });
      if (activeTask) throw new HousekeepingRequestError("Kamar sudah memiliki tugas housekeeping yang belum selesai", 409);

      const created = await tx.housekeeping.create({
        data: {
          ...parsed.data,
          startedAt: parsed.data.status === "IN_PROGRESS" ? new Date() : undefined,
          completedAt: parsed.data.status === "CLEAN" || parsed.data.status === "INSPECTED" ? new Date() : undefined,
        },
      });
      await tx.room.update({ where: { id: room.id }, data: { status: "CLEANING" } });
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          action: "CREATE",
          entityType: "Housekeeping",
          entityId: created.id,
          after: JSON.stringify({ roomId: room.id, status: created.status }),
        },
      });
      return created;
    }, { isolationLevel: "Serializable" });
    return Response.json(task, { status: 201 });
  } catch (error) {
    if (error instanceof HousekeepingRequestError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
