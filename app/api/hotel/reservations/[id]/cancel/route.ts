import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { isSameOrigin } from "@/src/lib/auth/security";
import { getSession } from "@/src/lib/auth/session";
import {
  getGuestReservationAccessToken,
  hashGuestReservationAccessToken,
  hasGuestReservationAccess,
} from "@/src/lib/hotel/guest-reservation-access";

class CancelReservationError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "CancelReservationError";
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }

  const { id } = await context.params;
  const session = await getSession();
  if (session && session.role !== "CUSTOMER") {
    return Response.json({ error: "Pembatalan hanya tersedia untuk pemilik reservasi" }, { status: 403 });
  }

  const guestToken = await getGuestReservationAccessToken(id);
  const hasGuestAccess = Boolean(guestToken && await hasGuestReservationAccess(id));
  if (!session && !hasGuestAccess) {
    return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${id} FOR UPDATE`);

      const guestOwnerWhere: Prisma.ReservationWhereInput | null = hasGuestAccess && guestToken
        ? {
            guestAccess: {
              is: {
                tokenHash: hashGuestReservationAccessToken(guestToken),
                expiresAt: { gt: new Date() },
              },
            },
          }
        : null;
      const customerOwnerWhere: Prisma.ReservationWhereInput | null = session
        ? { customer: { is: { userId: session.sub } } }
        : null;
      const ownerWhere: Prisma.ReservationWhereInput = customerOwnerWhere && guestOwnerWhere
        ? { OR: [customerOwnerWhere, guestOwnerWhere] }
        : customerOwnerWhere ?? guestOwnerWhere ?? {};
      const reservation = await tx.reservation.findFirst({
        where: { id, ...ownerWhere },
        select: { id: true, status: true, roomId: true },
      });
      if (!reservation) {
        throw new CancelReservationError("Reservasi tidak ditemukan", 404);
      }
      if (reservation.status === "CANCELLED") {
        return { status: reservation.status, alreadyCancelled: true };
      }
      if (reservation.status !== "PENDING" && reservation.status !== "CONFIRMED") {
        throw new CancelReservationError(
          "Reservasi tidak dapat dibatalkan setelah check-in atau setelah masa inap selesai",
          409,
        );
      }

      if (reservation.roomId) {
        await tx.$queryRaw(Prisma.sql`SELECT id FROM Room WHERE id = ${reservation.roomId} FOR UPDATE`);
      }

      const paidPayment = await tx.payment.findFirst({
        where: {
          reservationId: reservation.id,
          status: { in: ["SETTLEMENT", "CAPTURE"] },
        },
        select: { id: true },
      });
      if (paidPayment) {
        throw new CancelReservationError(
          "Reservasi memiliki pembayaran lunas. Hubungi staf hotel untuk proses refund sebelum pembatalan.",
          409,
        );
      }

      const activeMidtransPayment = await tx.payment.findFirst({
        where: {
          reservationId: reservation.id,
          provider: "MIDTRANS",
          status: "PENDING",
        },
        select: { id: true },
      });
      if (activeMidtransPayment) {
        throw new CancelReservationError(
          "Pembayaran gateway yang sedang berlangsung harus diselesaikan atau dibatalkan oleh staf hotel",
          409,
        );
      }

      const pendingPayments = await tx.payment.findMany({
        where: {
          reservationId: reservation.id,
          status: "PENDING",
        },
        select: { id: true },
      });
      const cancelledAt = new Date();
      await tx.reservation.update({
        where: { id: reservation.id },
        data: { status: "CANCELLED", cancelledAt },
      });

      for (const payment of pendingPayments) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: "CANCEL" },
        });
        await tx.paymentStatusHistory.create({
          data: {
            paymentId: payment.id,
            status: "CANCEL",
            source: "CUSTOMER_RESERVATION_CANCEL",
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: session?.sub ?? null,
          reservationId: reservation.id,
          action: "CUSTOMER_CANCEL_RESERVATION",
          entityType: "Reservation",
          entityId: reservation.id,
          before: JSON.stringify({ status: reservation.status }),
          after: JSON.stringify({
            status: "CANCELLED",
            cancelledPaymentIds: pendingPayments.map((payment) => payment.id),
          }),
        },
      });
      return { status: "CANCELLED", alreadyCancelled: false };
    }, { isolationLevel: "Serializable", timeout: 10000 });

    return Response.json(result);
  } catch (error) {
    if (error instanceof CancelReservationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Customer reservation cancellation failed", error);
    return Response.json({ error: "Reservasi belum dapat dibatalkan. Silakan coba kembali." }, { status: 500 });
  }
}
