import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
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
import {
  createMidtransSnap,
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
  getMidtransSandboxServerKey,
  midtransSnapRedirectUrl,
} from "./midtrans";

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
  return prisma.$transaction(async (tx) => {
    const accessWhere = getReservationAccessWhere(access);
    const reservation = await tx.reservation.findFirst({
      where: { id: reservationId, ...accessWhere },
      select: { id: true },
    });
    if (!reservation) throw new CustomerPaymentError("Reservasi tidak ditemukan", 404);

    await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${reservation.id} FOR UPDATE`);
    const ownedReservation = await tx.reservation.findFirst({
      where: { id: reservationId, ...accessWhere },
      select: {
        id: true,
        status: true,
        totalAmount: true,
        customer: {
          select: {
            fullName: true,
            phone: true,
            email: true,
            user: { select: { email: true } },
          },
        },
      },
    });
    if (!ownedReservation) throw new CustomerPaymentError("Reservasi tidak ditemukan", 404);
    if (ownedReservation.status !== "PENDING") {
      throw new CustomerPaymentError("Reservasi ini tidak dapat memulai pembayaran baru", 409);
    }
    const customerEmail = ownedReservation.customer.email ?? ownedReservation.customer.user?.email;
    if (!customerEmail) {
      throw new CustomerPaymentError("Email kontak reservasi tidak tersedia", 409);
    }

<<<<<<< HEAD
    const pending = await tx.payment.findFirst({
      where: {
        reservationId: ownedReservation.id,
=======
    const existing = await tx.payment.findFirst({
      where: {
        reservationId: ownedReservation.id,
        provider: "MIDTRANS",
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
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
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      if (!existing.snapToken) {
        throw new CustomerPaymentError("Pembayaran sedang diproses. Muat ulang halaman beberapa saat lagi.", 409);
      }
      return {
        id: existing.id,
        orderId: existing.orderId,
        status: existing.status,
        grossAmount: existing.grossAmount,
        snapToken: existing.snapToken,
        createdAt: existing.createdAt,
        customer: {
          fullName: ownedReservation.customer.fullName,
          phone: ownedReservation.customer.phone,
          email: customerEmail,
        },
        reused: true,
      };
    }

    const created = await tx.payment.create({
      data: {
        reservationId: ownedReservation.id,
        provider: "MIDTRANS",
        status: "PENDING",
        orderId: `UH-${randomUUID()}`,
        grossAmount: ownedReservation.totalAmount,
      },
    });
    await tx.paymentStatusHistory.create({
      data: {
        paymentId: created.id,
        status: "PENDING",
        source: "CUSTOMER_CREATE",
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: access.kind === "customer" ? access.userId : null,
        reservationId: ownedReservation.id,
        action: "CREATE_PAYMENT",
        entityType: "Payment",
        entityId: created.id,
        after: JSON.stringify({ status: "PENDING", provider: "MIDTRANS", guest: access.kind === "guest" }),
      },
    });

    return {
      id: created.id,
      orderId: created.orderId,
      status: created.status,
      grossAmount: created.grossAmount,
      snapToken: created.snapToken,
      createdAt: created.createdAt,
      customer: {
        fullName: ownedReservation.customer.fullName,
        phone: ownedReservation.customer.phone,
        email: customerEmail,
      },
      reused: false,
    };
  }, { isolationLevel: "Serializable", timeout: 10000 });
}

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
