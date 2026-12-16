import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { customerSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = customerSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  if (Object.keys(parsed.data).length === 0) return Response.json({ error: "Tidak ada perubahan yang dikirim" }, { status: 400 });
  const before = await prisma.customer.findUnique({ where: { id }, include: { user: true } });
  if (!before) return Response.json({ error: "Customer tidak ditemukan" }, { status: 404 });
  const { email, fullName, phone, ...customerData } = parsed.data;
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.update({
        where: { id },
        data: {
          ...customerData,
          ...(email !== undefined ? { email: email.toLowerCase() } : {}),
          ...(fullName !== undefined ? { fullName } : {}),
          ...(phone !== undefined ? { phone } : {}),
        },
      });
      const user = before.userId
        ? await tx.user.update({
          where: { id: before.userId },
          data: {
            ...(fullName !== undefined ? { name: fullName } : {}),
            ...(phone !== undefined ? { phone } : {}),
            ...(email !== undefined ? { email: email.toLowerCase() } : {}),
          },
          select: { email: true, status: true },
        })
        : null;
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          action: "UPDATE",
          entityType: "Customer",
          entityId: customer.id,
          after: JSON.stringify({ updatedFields: Object.keys(parsed.data) }),
        },
      });
      return { ...customer, user };
    });
    return Response.json(updated);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Email atau nomor telepon sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const customer = await prisma.customer.findUnique({ where: { id }, select: { id: true, userId: true } });
  if (!customer) return Response.json({ error: "Customer tidak ditemukan" }, { status: 404 });
  const userId = customer.userId;
  if (!userId) {
    return Response.json({ error: "Profil tamu tanpa akun tidak dapat diarsipkan" }, { status: 409 });
  }
  const activeReservations = await prisma.reservation.count({
    where: {
      customerId: id,
      status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
      checkOut: { gt: new Date() },
    },
  });
  if (activeReservations > 0) {
    return Response.json({ error: "Customer memiliki reservasi aktif dan tidak dapat diarsipkan" }, { status: 409 });
  }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { status: "DELETED" } });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        action: "ARCHIVE",
        entityType: "Customer",
        entityId: id,
        after: JSON.stringify({ accountStatus: "DELETED" }),
      },
    });
  });
  return Response.json({ success: true });
}
