import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { facilitySchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = facilitySchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  try {
    return Response.json(await prisma.facility.update({ where: { id }, data: parsed.data }));
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Fasilitas tidak ditemukan" }, { status: 404 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nama fasilitas sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const facility = await prisma.facility.findUnique({
    where: { id },
    select: { id: true, _count: { select: { roomTypes: true } } },
  });
  if (!facility) return Response.json({ error: "Fasilitas tidak ditemukan" }, { status: 404 });
  if (facility._count.roomTypes > 0) {
    return Response.json({ error: "Fasilitas masih digunakan oleh tipe kamar" }, { status: 409 });
  }
  await prisma.facility.delete({ where: { id } });
  return Response.json({ success: true });
}
