import { randomUUID } from "node:crypto";
import { Prisma, type PaymentProvider } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import { hashGuestReservationAccessToken } from "@/src/lib/hotel/guest-reservation-access";

export class CustomerPaymentError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "CustomerPaymentError";
  }
}

export type ReservationPaymentAccess =
  | { kind: "customer"; userId: string }
  | { kind: "guest"; token: string };

function getReservationAccessWhere(access: ReservationPaymentAccess): Prisma.ReservationWhereInput {
  if (access.kind === "customer") {
    return { customer: { is: { userId: access.userId } } };
  }
  return {
    guestAccess: {
      is: {
        tokenHash: hashGuestReservationAccessToken(access.token),
        expiresAt: { gt: new Date() },
      },
    },
  };
}

export async function startManualReservationPayment(
  reservationId: string,
  access: ReservationPaymentAccess,
  provider: Exclude<PaymentProvider, "MIDTRANS">,
  paymentType?: string,
) {
  return prisma.$transaction(async (tx) => {
    const accessWhere = getReservationAccessWhere(access);
    await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${reservationId} FOR UPDATE`);
    const reservation = await tx.reservation.findFirst({
      where: { id: reservationId, ...accessWhere },
      select: {
        id: true,
        status: true,
        totalAmount: true,
        code: true,
      },
    });
    if (!reservation) throw new CustomerPaymentError("Reservasi tidak ditemukan", 404);
    if (reservation.status !== "PENDING") {
      throw new CustomerPaymentError("Reservasi ini tidak dapat memulai pembayaran baru", 409);
    }

    const existing = await tx.payment.findFirst({
      where: {
        reservationId: reservation.id,
        status: "PENDING",
      },
      orderBy: { createdAt: "desc" },
    });
    if (existing) {
      if (existing.provider !== provider) {
        throw new CustomerPaymentError(
          "Masih ada pembayaran tertunda dengan metode lain. Selesaikan atau batalkan pembayaran tersebut terlebih dahulu.",
          409,
        );
      }
      return existing;
    }

    const payment = await tx.payment.create({
      data: {
        reservationId: reservation.id,
        provider,
        status: "PENDING",
        orderId: `UH-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
        grossAmount: reservation.totalAmount,
        paymentType: paymentType?.trim() || (
          provider === "CASH" ? "Tunai" : provider === "CARD" ? "Kartu" : "Transfer Bank"
        ),
      },
    });
    await tx.paymentStatusHistory.create({
      data: {
        paymentId: payment.id,
        status: "PENDING",
        source: "MANUAL_CUSTOMER_CREATE",
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: access.kind === "customer" ? access.userId : null,
        reservationId: reservation.id,
        action: "CREATE_MANUAL_PAYMENT",
        entityType: "Payment",
        entityId: payment.id,
        after: JSON.stringify({
          status: "PENDING",
          provider,
          paymentType: payment.paymentType,
          guest: access.kind === "guest",
        }),
      },
    });
    return payment;
  }, { isolationLevel: "Serializable", timeout: 10000 });
}
