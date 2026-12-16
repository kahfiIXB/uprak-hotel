import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { voucherUpdateSchema } from "@/src/lib/hotel/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = voucherUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data voucher tidak valid" }, { status: 400 });
  if (Object.keys(parsed.data).length === 0) return Response.json({ error: "Tidak ada perubahan yang dikirim" }, { status: 400 });

  const before = await prisma.voucher.findUnique({ where: { id } });
  if (!before) return Response.json({ error: "Voucher tidak ditemukan" }, { status: 404 });
  const startsAt = parsed.data.startsAt ? new Date(parsed.data.startsAt) : before.startsAt;
  const expiresAt = parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : before.expiresAt;
  const discountType = parsed.data.discountType ?? before.discountType;
  const discountValue = parsed.data.discountValue ?? before.discountValue.toNumber();
  const usageLimit = parsed.data.usageLimit === undefined ? before.usageLimit : parsed.data.usageLimit;
  if (expiresAt <= startsAt) {
    return Response.json({ error: "Tanggal kedaluwarsa harus setelah tanggal mulai" }, { status: 400 });
  }
  if (discountType === "PERCENTAGE" && discountValue > 100) {
    return Response.json({ error: "Diskon persentase maksimal 100%" }, { status: 400 });
  }
  if (usageLimit !== null && usageLimit < before.usedCount) {
    return Response.json({ error: "Batas penggunaan tidak boleh lebih kecil dari pemakaian saat ini" }, { status: 409 });
  }
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const voucher = await tx.voucher.update({
        where: { id },
        data: {
          ...parsed.data,
          startsAt,
          expiresAt,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          action: "UPDATE",
          entityType: "Voucher",
          entityId: id,
          before: JSON.stringify({ code: before.code, active: before.active, usedCount: before.usedCount }),
          after: JSON.stringify({ code: voucher.code, active: voucher.active, usedCount: voucher.usedCount }),
        },
      });
      return voucher;
    });
    return Response.json(updated);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Kode voucher sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const voucher = await prisma.voucher.findUnique({ where: { id } });
  if (!voucher) return Response.json({ error: "Voucher tidak ditemukan" }, { status: 404 });
  if (voucher.usedCount > 0) return Response.json({ error: "Voucher sudah pernah digunakan; nonaktifkan, jangan hapus" }, { status: 409 });
  await prisma.$transaction(async (tx) => {
    await tx.voucher.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        action: "DELETE",
        entityType: "Voucher",
        entityId: id,
        before: JSON.stringify({ code: voucher.code, active: voucher.active }),
      },
    });
  });
  return Response.json({ success: true });
}
