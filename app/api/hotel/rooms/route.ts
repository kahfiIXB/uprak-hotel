import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { roomCreateSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";
import { listRooms } from "@/src/lib/hotel/room-service";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await listRooms(search));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const parsed = roomCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  const roomType = await prisma.roomType.findUnique({
    where: { id: parsed.data.roomTypeId },
    select: { id: true },
  });
  if (!roomType) return Response.json({ error: "Tipe kamar tidak ditemukan" }, { status: 400 });
  try {
    const room = await prisma.room.create({ data: parsed.data, include: { roomType: true } });
    return Response.json(room, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nomor kamar sudah digunakan" }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2003") {
      return Response.json({ error: "Tipe kamar tidak ditemukan" }, { status: 400 });
    }
    throw error;
  }
}
