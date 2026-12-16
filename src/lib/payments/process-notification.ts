import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import {
  isPaymentTransitionAllowed,
  reservationStatusFromPayment,
} from "./payment-service";
import {
  mapMidtransStatus,
  midtransNotificationKey,
  type MidtransNotification,
} from "./midtrans";

export async function processMidtransNotification(
  notification: MidtransNotification,
  source: "WEBHOOK" | "STATUS_CHECK",
) {
  const payment = await prisma.payment.findUnique({
    where: { orderId: notification.order_id },
  });
  if (!payment) throw new Error("Pembayaran tidak ditemukan");

  if (payment.grossAmount.toString() !== notification.gross_amount) {
    throw new Error("Nominal Midtrans tidak sesuai reservasi");
  }

  const nextStatus = mapMidtransStatus(notification);
  const notificationKey = midtransNotificationKey(notification);

  try {
    return await prisma.$transaction(async (tx) => {
      const before = await tx.payment.findUnique({
        where: { id: payment.id },
      });
      if (!before) throw new Error("Pembayaran tidak ditemukan");

      if (!isPaymentTransitionAllowed(before.status, nextStatus)) {
        return { duplicate: true, status: before.status };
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
          signatureKey: notification.signature_key,
          rawNotification: JSON.stringify(notification),
          paidAt: paid ? before.paidAt ?? new Date() : before.paidAt,
        },
      });

      const reservationStatus = reservationStatusFromPayment(nextStatus);
      if (reservationStatus) {
        await tx.reservation.update({
          where: { id: payment.reservationId },
          data: {
            status: reservationStatus,
            ...(reservationStatus === "CANCELLED" ? { cancelledAt: new Date() } : {}),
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
          after: JSON.stringify({ status: nextStatus }),
        },
      });

      return { duplicate: false, status: updated.status };
    }, { isolationLevel: "Serializable", timeout: 10000 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { duplicate: true, status: payment.status };
    }
    throw error;
  }
}
