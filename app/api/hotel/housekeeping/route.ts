import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { housekeepingSchema } from "@/src/lib/hotel/validators";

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
  const parsed = housekeepingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  const task = await prisma.$transaction(async (tx) => {
    const created = await tx.housekeeping.create({
      data: {
        ...parsed.data,
        startedAt: parsed.data.status === "IN_PROGRESS" ? new Date() : undefined,
        completedAt: parsed.data.status === "CLEAN" || parsed.data.status === "INSPECTED" ? new Date() : undefined,
      },
    });
    await tx.room.update({
      where: { id: parsed.data.roomId },
      data: { status: parsed.data.status === "CLEAN" || parsed.data.status === "INSPECTED" ? "AVAILABLE" : "CLEANING" },
    });
    return created;
  });
  return Response.json(task, { status: 201 });
}
