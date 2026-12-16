import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { roomCreateSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = roomCreateSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  if (Object.keys(parsed.data).length === 0) {
    return Response.json({ error: "Tidak ada perubahan yang dikirim" }, { status: 400 });
  }
  if (parsed.data.roomTypeId) {
    const roomType = await prisma.roomType.findUnique({
      where: { id: parsed.data.roomTypeId },
      select: { id: true },
    });
    if (!roomType) return Response.json({ error: "Tipe kamar tidak ditemukan" }, { status: 400 });
  }
  try {
    const room = await prisma.room.update({ where: { id }, data: parsed.data, include: { roomType: true } });
    return Response.json(room);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Kamar tidak ditemukan" }, { status: 404 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nomor kamar sudah digunakan" }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2003") {
      return Response.json({ error: "Tipe kamar tidak ditemukan" }, { status: 400 });
    }
    throw error;
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  try {
    const [reservations, housekeeping] = await Promise.all([
      prisma.reservation.count({ where: { roomId: id } }),
      prisma.housekeeping.count({ where: { roomId: id } }),
    ]);
    if (reservations > 0) {
      return Response.json({ error: "Kamar tidak dapat dihapus karena memiliki riwayat reservasi" }, { status: 409 });
    }
    if (housekeeping > 0) {
      return Response.json({ error: "Kamar tidak dapat dihapus karena memiliki riwayat housekeeping" }, { status: 409 });
    }
    await prisma.room.delete({ where: { id } });
    return Response.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Kamar tidak ditemukan" }, { status: 404 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2003") {
      return Response.json({ error: "Kamar masih digunakan oleh data operasional" }, { status: 409 });
    }
    throw error;
  }
}
