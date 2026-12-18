import { randomUUID } from "node:crypto";
import { Prisma, type PaymentProvider } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
<<<<<<< HEAD
import {
  getGuestReservationAccessToken,
  hasGuestReservationAccess,
  hashGuestReservationAccessToken,
} from "@/src/lib/hotel/guest-reservation-access";
import { getSession } from "@/src/lib/auth/session";
import {
  createMidtransSnap,
  getMidtransSnapFailureMessage,
=======
import { hashGuestReservationAccessToken } from "@/src/lib/hotel/guest-reservation-access";
<<<<<<< HEAD
=======
import {
  createMidtransSnap,
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
  getMidtransSandboxServerKey,
  midtransSnapRedirectUrl,
} from "./midtrans";
>>>>>>> origin/main

export class CustomerPaymentError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "CustomerPaymentError";
  }
}

export type ReservationPaymentAccess =
  | { kind: "customer"; userId: string }
  | { kind: "guest"; token: string };

<<<<<<< HEAD
export function getReservationAccessWhere(access: ReservationPaymentAccess): Prisma.ReservationWhereInput {
=======
function getReservationAccessWhere(access: ReservationPaymentAccess): Prisma.ReservationWhereInput {
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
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

<<<<<<< HEAD
export async function startManualReservationPayment(
  reservationId: string,
  access: ReservationPaymentAccess,
  provider: Exclude<PaymentProvider, "MIDTRANS">,
  paymentType?: string,
) {
=======
<<<<<<< HEAD
export async function getCustomerReservationPaymentAccess(reservationId: string) {
  const session = await getSession();
  const guestToken = await getGuestReservationAccessToken(reservationId);
  if (guestToken && await hasGuestReservationAccess(reservationId)) {
    return { kind: "guest" as const, token: guestToken };
  }
  if (session?.role === "CUSTOMER") {
    return { kind: "customer" as const, userId: session.sub };
  }
  return null;
}

=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
async function createOrReusePayment(reservationId: string, access: ReservationPaymentAccess) {
>>>>>>> origin/main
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

<<<<<<< HEAD
    const pending = await tx.payment.findFirst({
      where: {
        reservationId: ownedReservation.id,
=======
    const existing = await tx.payment.findFirst({
      where: {
<<<<<<< HEAD
        reservationId: reservation.id,
=======
        reservationId: ownedReservation.id,
        provider: "MIDTRANS",
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main
        status: "PENDING",
      },
      orderBy: { createdAt: "desc" },
    });
<<<<<<< HEAD
    if (pending && pending.provider !== "MIDTRANS") {
      throw new CustomerPaymentError(
        "Masih ada transaksi pembayaran lain yang menunggu. Selesaikan atau tunggu transaksi tersebut terlebih dahulu.",
        409,
      );
    }
    if (pending) {
      const existing = pending;
=======
    if (existing) {
<<<<<<< HEAD
      if (existing.provider !== provider) {
        throw new CustomerPaymentError(
          "Masih ada pembayaran tertunda dengan metode lain. Selesaikan atau batalkan pembayaran tersebut terlebih dahulu.",
          409,
        );
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      if (!existing.snapToken) {
        throw new CustomerPaymentError("Pembayaran sedang diproses. Muat ulang halaman beberapa saat lagi.", 409);
>>>>>>> origin/main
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
<<<<<<< HEAD
=======

async function markSnapCreationFailed(paymentId: string, error: unknown) {
  const reason = error instanceof Error ? error.message : "Kesalahan tidak diketahui";
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw(Prisma.sql`SELECT id FROM Payment WHERE id = ${paymentId} FOR UPDATE`);
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.status !== "PENDING") return;

    await tx.payment.update({
      where: { id: paymentId },
      data: { status: "FAILED" },
    });
    await tx.paymentStatusHistory.create({
      data: {
        paymentId,
        status: "FAILED",
        source: "SNAP_CREATE_FAILED",
        payload: JSON.stringify({ reason }),
      },
    });
    await tx.auditLog.create({
      data: {
        reservationId: payment.reservationId,
        action: "MIDTRANS_SNAP_CREATE_FAILED",
        entityType: "Payment",
        entityId: paymentId,
        before: JSON.stringify({ status: payment.status }),
        after: JSON.stringify({ status: "FAILED" }),
      },
    });
  }, { isolationLevel: "Serializable", timeout: 10000 });
}

function getPaymentFinishUrl(reservationId: string) {
  const configuredBaseUrl = process.env.APP_BASE_URL?.trim();
  if (!configuredBaseUrl) {
    throw new CustomerPaymentError("APP_BASE_URL belum dikonfigurasi untuk kembali ke reservasi.", 503);
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(configuredBaseUrl);
  } catch {
    throw new CustomerPaymentError("APP_BASE_URL tidak valid.", 503);
  }
  const localHttpAllowed = process.env.NODE_ENV !== "production"
    && baseUrl.protocol === "http:"
    && ["localhost", "127.0.0.1", "::1"].includes(baseUrl.hostname);
  if (
    (baseUrl.protocol !== "https:" && !localHttpAllowed) ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.pathname !== "/" ||
    baseUrl.search ||
    baseUrl.hash
  ) {
    throw new CustomerPaymentError("APP_BASE_URL harus berupa origin HTTPS yang valid.", 503);
  }

  return new URL(
    `/reservations/${encodeURIComponent(reservationId)}?payment=return`,
    baseUrl,
  ).toString();
}

export async function startReservationPayment(
  reservationId: string,
  access: ReservationPaymentAccess,
) {
  try {
    getMidtransSandboxServerKey();
  } catch (error) {
    throw new CustomerPaymentError(
      error instanceof Error ? error.message : "Konfigurasi Midtrans Sandbox belum siap",
      503,
    );
  }
  const finishUrl = getPaymentFinishUrl(reservationId);
  const payment = await createOrReusePayment(reservationId, access);
  if (payment.reused && payment.snapToken) {
    return {
      payment: {
        id: payment.id,
        orderId: payment.orderId,
        status: payment.status,
        grossAmount: payment.grossAmount.toNumber(),
        createdAt: payment.createdAt.toISOString(),
      },
      redirectUrl: midtransSnapRedirectUrl(payment.snapToken),
    };
  }

  try {
    const snap = await createMidtransSnap({
      orderId: payment.orderId,
      grossAmount: payment.grossAmount.toNumber(),
      customerName: payment.customer.fullName,
      customerEmail: payment.customer.email,
      customerPhone: payment.customer.phone,
      finishUrl,
    });
    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: { snapToken: snap.snapToken },
      select: { id: true, orderId: true, status: true, grossAmount: true, createdAt: true },
    });
    return {
      payment: {
        ...updated,
        grossAmount: updated.grossAmount.toNumber(),
        createdAt: updated.createdAt.toISOString(),
      },
      redirectUrl: snap.redirectUrl,
    };
  } catch (error) {
    try {
      await markSnapCreationFailed(payment.id, error);
    } catch (updateError) {
      console.error("Failed to record Midtrans Snap creation failure", updateError);
    }
    throw new CustomerPaymentError(
<<<<<<< HEAD
      getMidtransSnapFailureMessage(error),
=======
      "Pembayaran belum dapat dimulai. Silakan coba kembali atau hubungi staf hotel.",
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      502,
    );
  }
}
>>>>>>> origin/main
