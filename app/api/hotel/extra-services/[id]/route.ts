import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { extraServiceSchema } from "@/src/lib/hotel/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = extraServiceSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  if (Object.keys(parsed.data).length === 0) return Response.json({ error: "Tidak ada perubahan yang dikirim" }, { status: 400 });
  try {
    const service = await prisma.$transaction(async (tx) => {
      const before = await tx.extraService.findUnique({ where: { id } });
      if (!before) return null;
      const updated = await tx.extraService.update({ where: { id }, data: parsed.data });
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          action: "UPDATE",
          entityType: "ExtraService",
          entityId: id,
          before: JSON.stringify({ name: before.name, price: before.price.toNumber(), active: before.active }),
          after: JSON.stringify({ name: updated.name, price: updated.price.toNumber(), active: updated.active }),
        },
      });
      return updated;
    });
    if (!service) return Response.json({ error: "Layanan tidak ditemukan" }, { status: 404 });
    return Response.json(service);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nama layanan sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const service = await prisma.extraService.findUnique({
    where: { id },
    include: { _count: { select: { reservations: true } } },
  });
  if (!service) return Response.json({ error: "Layanan tidak ditemukan" }, { status: 404 });
  if (service._count.reservations > 0) {
    return Response.json({ error: "Layanan sudah digunakan pada reservasi; nonaktifkan jika tidak lagi ditawarkan" }, { status: 409 });
  }
  await prisma.$transaction(async (tx) => {
    await tx.extraService.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        action: "DELETE",
        entityType: "ExtraService",
        entityId: id,
        before: JSON.stringify({ name: service.name, active: service.active }),
      },
    });
  });
  return Response.json({ success: true });
}
