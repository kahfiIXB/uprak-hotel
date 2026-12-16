import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { roomTypeCreateSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = roomTypeCreateSchema.partial().refine(
    (data) => Object.keys(data).length > 0,
    "Tidak ada perubahan yang dikirim",
  ).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  const { facilityIds, ...data } = parsed.data;
  if (facilityIds?.length) {
    const facilityCount = await prisma.facility.count({ where: { id: { in: facilityIds } } });
    if (facilityCount !== facilityIds.length) {
      return Response.json({ error: "Satu atau beberapa fasilitas tidak ditemukan" }, { status: 400 });
    }
  }
  try {
    const roomType = await prisma.$transaction(async (tx) => {
      await tx.roomType.update({ where: { id }, data });
      if (facilityIds !== undefined) {
        await tx.roomTypeFacility.deleteMany({ where: { roomTypeId: id } });
        if (facilityIds.length > 0) {
          await tx.roomTypeFacility.createMany({
            data: facilityIds.map((facilityId) => ({ roomTypeId: id, facilityId })),
          });
        }
      }
      return tx.roomType.findUnique({
        where: { id },
        include: { facilities: { include: { facility: true } }, _count: { select: { rooms: true } } },
      });
    });
    if (!roomType) return Response.json({ error: "Tipe kamar tidak ditemukan" }, { status: 404 });
    return Response.json(roomType);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Tipe kamar tidak ditemukan" }, { status: 404 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nama tipe kamar sudah digunakan" }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2003") {
      return Response.json({ error: "Satu atau beberapa fasilitas tidak ditemukan" }, { status: 400 });
    }
    throw error;
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const rooms = await prisma.room.count({ where: { roomTypeId: id } });
  if (rooms > 0) return Response.json({ error: "Tipe kamar masih digunakan oleh kamar" }, { status: 409 });
  try {
    await prisma.roomType.delete({ where: { id } });
    return Response.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Tipe kamar tidak ditemukan" }, { status: 404 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2003") {
      return Response.json({ error: "Tipe kamar masih digunakan oleh kamar" }, { status: 409 });
    }
    throw error;
  }
}
