import { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";

const manualPaymentStatusSchema = z.object({
  status: z.enum(["PENDING", "SETTLEMENT", "CAPTURE", "DENY", "CANCEL", "REFUND", "FAILED"]),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = manualPaymentStatusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Status pembayaran tidak valid" }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM Payment WHERE id = ${id} FOR UPDATE`);
      const before = await tx.payment.findUnique({ where: { id } });
      if (!before) throw new Error("Pembayaran tidak ditemukan");
      if (before.provider === "MIDTRANS") {
        throw new Error("Pembayaran lama Midtrans tidak dapat dikonfirmasi manual");
      }
      if (before.status === parsed.data.status) return before;

      const updated = await tx.payment.update({
        where: { id },
        data: {
          status: parsed.data.status,
          paidAt: parsed.data.status === "SETTLEMENT" || parsed.data.status === "CAPTURE"
            ? before.paidAt ?? new Date()
            : before.paidAt,
        },
      });
      await tx.paymentStatusHistory.create({
        data: {
          paymentId: id,
          status: parsed.data.status,
          source: "MANUAL_STAFF_UPDATE",
        },
      });
      if (parsed.data.status === "SETTLEMENT" || parsed.data.status === "CAPTURE") {
        await tx.reservation.update({
          where: { id: before.reservationId },
          data: { status: "CONFIRMED" },
        });
      } else if (parsed.data.status === "CANCEL" || parsed.data.status === "REFUND") {
        await tx.reservation.update({
          where: { id: before.reservationId },
          data: { status: "CANCELLED", cancelledAt: new Date() },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          reservationId: before.reservationId,
          action: "MANUAL_PAYMENT_STATUS_UPDATE",
          entityType: "Payment",
          entityId: id,
          before: JSON.stringify({ status: before.status }),
          after: JSON.stringify({ status: parsed.data.status }),
        },
      });
      return updated;
    }, { isolationLevel: "Serializable", timeout: 10000 });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Status pembayaran gagal diperbarui";
    const status = message === "Pembayaran tidak ditemukan" ? 404 : 409;
    return Response.json({ error: message }, { status });
  }
}
