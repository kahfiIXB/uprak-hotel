import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { roomCreateSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = roomCreateSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  try {
    const room = await prisma.room.update({ where: { id }, data: parsed.data, include: { roomType: true } });
    return Response.json(room);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Kamar tidak ditemukan" }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const active = await prisma.reservation.count({
    where: { roomId: id, status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] } },
  });
  if (active > 0) return Response.json({ error: "Kamar masih memiliki reservasi aktif" }, { status: 409 });
  try {
    await prisma.room.delete({ where: { id } });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Kamar tidak ditemukan atau tidak dapat dihapus" }, { status: 409 });
  }
}
