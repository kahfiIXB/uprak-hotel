import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { roomTypeCreateSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = roomTypeCreateSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const { facilityIds, ...data } = parsed.data;
  await prisma.$transaction(async (tx) => {
    await tx.roomType.update({ where: { id }, data });
    if (facilityIds) {
      await tx.roomTypeFacility.deleteMany({ where: { roomTypeId: id } });
      await tx.roomTypeFacility.createMany({
        data: facilityIds.map((facilityId) => ({ roomTypeId: id, facilityId })),
        skipDuplicates: true,
      });
    }
  });
  return Response.json(await prisma.roomType.findUnique({ where: { id }, include: { facilities: { include: { facility: true } } } }));
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const rooms = await prisma.room.count({ where: { roomTypeId: id } });
  if (rooms > 0) return Response.json({ error: "Tipe kamar masih digunakan oleh kamar" }, { status: 409 });
  await prisma.roomType.delete({ where: { id } });
  return Response.json({ success: true });
}
