import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import {
  isPaymentTransitionAllowed,
  reservationStatusFromPayment,
} from "./payment-service";
import {
  mapMidtransStatus,
  midtransNotificationKey,
  type MidtransPaymentUpdate,
} from "./midtrans";

export class PaymentNotificationError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "PaymentNotificationError";
  }
}

export async function processMidtransNotification(
  notification: MidtransPaymentUpdate,
  source: "WEBHOOK" | "STATUS_CHECK",
) {
  const payment = await prisma.payment.findUnique({
    where: { orderId: notification.order_id },
  });
  if (!payment || payment.provider !== "MIDTRANS") {
    throw new PaymentNotificationError("Pembayaran tidak ditemukan", 404);
  }

  const notifiedAmount = new Prisma.Decimal(notification.gross_amount);
  if (!payment.grossAmount.equals(notifiedAmount)) {
    throw new PaymentNotificationError("Nominal Midtrans tidak sesuai pembayaran", 409);
  }

  const nextStatus = mapMidtransStatus(notification);
  const notificationKey = midtransNotificationKey(notification);

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM Payment WHERE id = ${payment.id} FOR UPDATE`);
      const before = await tx.payment.findUnique({
        where: { id: payment.id },
      });
      if (!before) throw new PaymentNotificationError("Pembayaran tidak ditemukan", 404);

      if (
        before.status === nextStatus ||
        !isPaymentTransitionAllowed(before.status, nextStatus)
      ) {
        return { duplicate: true, status: before.status };
      }

      await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${payment.reservationId} FOR UPDATE`);
      const reservationBefore = await tx.reservation.findUnique({
        where: { id: payment.reservationId },
        select: { status: true },
      });
      if (!reservationBefore) {
        throw new PaymentNotificationError("Reservasi pembayaran tidak ditemukan", 404);
      }

      await tx.paymentStatusHistory.create({
        data: {
          paymentId: payment.id,
          status: nextStatus,
          source,
          notificationKey,
          payload: JSON.stringify(notification),
        },
      });

      const paid = nextStatus === "SETTLEMENT" || nextStatus === "CAPTURE";
      const updated = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: nextStatus,
          providerTxnId: notification.transaction_id ?? before.providerTxnId,
          paymentType: notification.payment_type ?? before.paymentType,
          signatureKey: notification.signature_key ?? before.signatureKey,
          rawNotification: JSON.stringify(notification),
          paidAt: paid ? before.paidAt ?? new Date() : before.paidAt,
        },
      });

      const nextReservationStatus = reservationStatusFromPayment(nextStatus);
      if (nextReservationStatus && reservationBefore.status === "PENDING") {
        await tx.reservation.update({
          where: { id: payment.reservationId },
          data: {
            status: nextReservationStatus,
            ...(nextReservationStatus === "CANCELLED" ? { cancelledAt: new Date() } : {}),
          },
        });
        await tx.auditLog.create({
          data: {
            reservationId: payment.reservationId,
            action: "PAYMENT_RESERVATION_STATUS_UPDATE",
            entityType: "Reservation",
            entityId: payment.reservationId,
            before: JSON.stringify({ status: reservationBefore.status }),
            after: JSON.stringify({ status: nextReservationStatus }),
          },
        });
      }

      await tx.auditLog.create({
        data: {
          reservationId: payment.reservationId,
          action: "MIDTRANS_STATUS_UPDATE",
          entityType: "Payment",
          entityId: payment.id,
          before: JSON.stringify({ status: before.status }),
          after: JSON.stringify({ status: nextStatus, source }),
        },
      });

      return { duplicate: false, status: updated.status };
    }, { isolationLevel: "Serializable", timeout: 10000 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const current = await prisma.payment.findUnique({ where: { id: payment.id }, select: { status: true } });
      return { duplicate: true, status: current?.status ?? payment.status };
    }
    throw error;
  }
}
