import { Prisma, type PaymentStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { paymentStatusSchema } from "@/src/lib/hotel/validators";

const allowedManualTransitions: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ["SETTLEMENT", "CAPTURE", "DENY", "CANCEL", "FAILED"],
  SETTLEMENT: ["REFUND"],
  CAPTURE: ["REFUND"],
  DENY: [],
  EXPIRE: [],
  CANCEL: [],
  REFUND: [],
  FAILED: [],
};

class ManualPaymentUpdateError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ManualPaymentUpdateError";
  }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });

  const { id } = await context.params;
  const parsed = paymentStatusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Status pembayaran tidak valid" }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const snapshot = await tx.payment.findUnique({
        where: { id },
        select: { reservationId: true },
      });
      if (!snapshot) throw new ManualPaymentUpdateError("Pembayaran tidak ditemukan", 404);

      await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${snapshot.reservationId} FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM Payment WHERE id = ${id} FOR UPDATE`);

      const before = await tx.payment.findUnique({ where: { id } });
      if (!before) throw new ManualPaymentUpdateError("Pembayaran tidak ditemukan", 404);
      if (before.provider === "MIDTRANS") {
        throw new ManualPaymentUpdateError("Pembayaran lama Midtrans tidak dapat diubah manual", 409);
      }
      if (before.status === parsed.data.status) return before;
      if (!allowedManualTransitions[before.status].includes(parsed.data.status)) {
        throw new ManualPaymentUpdateError(
          `Transisi pembayaran dari ${before.status} ke ${parsed.data.status} tidak diizinkan`,
          409,
        );
      }

      const reservation = await tx.reservation.findUnique({
        where: { id: before.reservationId },
        select: { id: true, status: true },
      });
      if (!reservation) throw new ManualPaymentUpdateError("Reservasi tidak ditemukan", 404);

      const confirmsPayment = parsed.data.status === "SETTLEMENT" || parsed.data.status === "CAPTURE";
      const cancelsPayment = parsed.data.status === "CANCEL" || parsed.data.status === "REFUND";
      const reservationCanBeCancelled = reservation.status === "PENDING" || reservation.status === "CONFIRMED";

      if (confirmsPayment && (reservation.status === "CANCELLED" || reservation.status === "NO_SHOW")) {
        throw new ManualPaymentUpdateError("Reservasi yang dibatalkan atau tidak hadir tidak dapat dilunasi", 409);
      }
      if (cancelsPayment && reservationCanBeCancelled) {
        const otherSettledPayment = await tx.payment.findFirst({
          where: {
            reservationId: reservation.id,
            id: { not: before.id },
            status: { in: ["SETTLEMENT", "CAPTURE"] },
          },
          select: { id: true },
        });
        if (otherSettledPayment) {
          throw new ManualPaymentUpdateError("Reservasi memiliki pembayaran lain yang sudah lunas", 409);
        }
      }

      const updated = await tx.payment.update({
        where: { id },
        data: {
          status: parsed.data.status,
          paidAt: confirmsPayment ? before.paidAt ?? new Date() : before.paidAt,
        },
      });
      await tx.paymentStatusHistory.create({
        data: {
          paymentId: id,
          status: parsed.data.status,
          source: "MANUAL_STAFF_UPDATE",
        },
      });

      if (confirmsPayment && reservation.status === "PENDING") {
        await tx.reservation.update({
          where: { id: reservation.id },
          data: { status: "CONFIRMED" },
        });
      } else if (cancelsPayment && reservationCanBeCancelled) {
        await tx.reservation.update({
          where: { id: reservation.id },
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

    return Response.json({
      ...result,
      grossAmount: result.grossAmount.toNumber(),
    });
  } catch (error) {
    if (error instanceof ManualPaymentUpdateError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Manual payment status update failed", error);
    return Response.json({ error: "Status pembayaran gagal diperbarui" }, { status: 500 });
  }
}
