import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { roomTypeCreateSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";
import { listRoomTypes } from "@/src/lib/hotel/room-service";

export async function GET() {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  return Response.json(await listRoomTypes());
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const parsed = roomTypeCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  const { facilityIds, ...data } = parsed.data;
  if (facilityIds?.length) {
    const facilityCount = await prisma.facility.count({ where: { id: { in: facilityIds } } });
    if (facilityCount !== facilityIds.length) {
      return Response.json({ error: "Satu atau beberapa fasilitas tidak ditemukan" }, { status: 400 });
    }
  }
  try {
    const roomType = await prisma.roomType.create({
      data: {
        ...data,
        basePrice: data.basePrice,
        ...(facilityIds?.length
          ? { facilities: { create: facilityIds.map((facilityId) => ({ facility: { connect: { id: facilityId } } })) } }
          : {}),
      },
      include: {
        facilities: { include: { facility: true } },
        _count: { select: { rooms: true } },
      },
    });
    return Response.json(roomType, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nama tipe kamar sudah digunakan" }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2003") {
      return Response.json({ error: "Satu atau beberapa fasilitas tidak ditemukan" }, { status: 400 });
    }
    throw error;
  }
}
