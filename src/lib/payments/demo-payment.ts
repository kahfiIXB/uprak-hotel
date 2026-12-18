import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import type { DemoPaymentOutcome, DemoPaymentType } from "@/src/lib/hotel/validators";
import {
  CustomerPaymentError,
  getReservationAccessWhere,
  type ReservationPaymentAccess,
} from "./customer-payment";
import { isPaymentTransitionAllowed, reservationStatusFromPayment } from "./payment-service";

const DEMO_PAYMENT_EXPIRY_MS = 15 * 60 * 1000;

export function isDemoPaymentEnabled() {
  return process.env.DEMO_PAYMENT_ENABLED === "true";
}

export async function getDemoPaymentReservationId(orderId: string) {
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    select: { reservationId: true, provider: true },
  });
  return payment?.provider === "DEMO" ? payment.reservationId : null;
}

export async function createDemoPayment(
  reservationId: string,
  paymentType: DemoPaymentType,
  access: ReservationPaymentAccess,
) {
  return prisma.$transaction(async (tx) => {
    const accessWhere = getReservationAccessWhere(access);
    const visibleReservation = await tx.reservation.findFirst({
      where: { id: reservationId, ...accessWhere },
      select: { id: true },
    });
    if (!visibleReservation) throw new CustomerPaymentError("Reservasi tidak ditemukan", 404);

    await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${visibleReservation.id} FOR UPDATE`);
    const reservation = await tx.reservation.findFirst({
      where: { id: reservationId, ...accessWhere },
      select: { id: true, status: true, totalAmount: true },
    });
    if (!reservation) throw new CustomerPaymentError("Reservasi tidak ditemukan", 404);
    if (reservation.status !== "PENDING") {
      throw new CustomerPaymentError("Reservasi ini tidak dapat memulai pembayaran baru", 409);
    }

    const pending = await tx.payment.findFirst({
      where: { reservationId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    if (pending) {
      if (pending.provider !== "DEMO") {
        throw new CustomerPaymentError(
          "Masih ada transaksi pembayaran lain yang menunggu. Selesaikan atau tunggu transaksi tersebut terlebih dahulu.",
          409,
        );
      }
      return {
        id: pending.id,
        orderId: pending.orderId,
        status: pending.status,
        grossAmount: pending.grossAmount.toNumber(),
        paymentType: pending.paymentType,
        createdAt: pending.createdAt.toISOString(),
        expiresAt: pending.expiresAt?.toISOString() ?? null,
        reused: true,
      };
    }

    const created = await tx.payment.create({
      data: {
        reservationId,
        provider: "DEMO",
        status: "PENDING",
        orderId: `VELORA-DEMO-${randomUUID()}`,
        grossAmount: reservation.totalAmount,
        paymentType,
        expiresAt: new Date(Date.now() + DEMO_PAYMENT_EXPIRY_MS),
      },
    });
    await tx.paymentStatusHistory.create({
      data: {
        paymentId: created.id,
        status: "PENDING",
        source: "DEMO_CREATE",
        payload: JSON.stringify({ simulation: true, paymentType }),
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: access.kind === "customer" ? access.userId : null,
        reservationId,
        action: "CREATE_DEMO_PAYMENT",
        entityType: "Payment",
        entityId: created.id,
        after: JSON.stringify({ status: "PENDING", provider: "DEMO", simulation: true }),
      },
    });

    return {
      id: created.id,
      orderId: created.orderId,
      status: created.status,
      grossAmount: created.grossAmount.toNumber(),
      paymentType: created.paymentType,
      createdAt: created.createdAt.toISOString(),
      expiresAt: created.expiresAt?.toISOString() ?? null,
      reused: false,
    };
  }, { isolationLevel: "Serializable", timeout: 10000 });
}

export async function simulateDemoPaymentOutcome(
  orderId: string,
  outcome: DemoPaymentOutcome,
  access: ReservationPaymentAccess,
) {
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    select: { id: true, reservationId: true, provider: true },
  });
  if (!payment || payment.provider !== "DEMO") {
    throw new CustomerPaymentError("Pembayaran demo tidak ditemukan", 404);
  }

  const accessWhere = getReservationAccessWhere(access);
  const visibleReservation = await prisma.reservation.findFirst({
    where: { id: payment.reservationId, ...accessWhere },
    select: { id: true },
  });
  if (!visibleReservation) throw new CustomerPaymentError("Pembayaran demo tidak ditemukan", 404);

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw(Prisma.sql`SELECT id FROM Payment WHERE id = ${payment.id} FOR UPDATE`);
    await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${payment.reservationId} FOR UPDATE`);

    const current = await tx.payment.findUnique({
      where: { id: payment.id },
      include: { reservation: { select: { status: true } } },
    });
    if (!current || current.provider !== "DEMO") {
      throw new CustomerPaymentError("Pembayaran demo tidak ditemukan", 404);
    }
    const stillVisible = await tx.reservation.findFirst({
      where: { id: current.reservationId, ...accessWhere },
      select: { id: true },
    });
    if (!stillVisible) throw new CustomerPaymentError("Pembayaran demo tidak ditemukan", 404);

    if (current.status !== "PENDING") {
      return {
        duplicate: true,
        status: current.status,
        reservationStatus: current.reservation.status,
      };
    }
    if (
      outcome !== "EXPIRE"
      && current.expiresAt
      && current.expiresAt.getTime() <= Date.now()
    ) {
      throw new CustomerPaymentError("Waktu simulasi telah habis. Pilih hasil kedaluwarsa.", 409);
    }
    if (outcome === "SETTLEMENT" && current.reservation.status !== "PENDING") {
      throw new CustomerPaymentError("Reservasi tidak lagi menunggu pembayaran", 409);
    }
    if (!isPaymentTransitionAllowed(current.status, outcome)) {
      throw new CustomerPaymentError("Perubahan status simulasi tidak valid", 409);
    }

    const nextReservationStatus = reservationStatusFromPayment(outcome);
    const payload = JSON.stringify({
      simulation: true,
      outcome,
      paymentType: current.paymentType,
      grossAmount: current.grossAmount.toNumber(),
    });
    const now = new Date();
    const updated = await tx.payment.update({
      where: { id: current.id },
      data: {
        status: outcome,
        rawNotification: payload,
        paidAt: outcome === "SETTLEMENT" ? current.paidAt ?? now : current.paidAt,
      },
    });
    await tx.paymentStatusHistory.create({
      data: {
        paymentId: current.id,
        status: outcome,
        source: "DEMO_SIMULATION",
        notificationKey: `DEMO:${current.id}:${outcome}`,
        payload,
      },
    });

    if (nextReservationStatus && current.reservation.status === "PENDING") {
      await tx.reservation.update({
        where: { id: current.reservationId },
        data: {
          status: nextReservationStatus,
          ...(nextReservationStatus === "CANCELLED" ? { cancelledAt: now } : {}),
        },
      });
      await tx.auditLog.create({
        data: {
          reservationId: current.reservationId,
          action: "DEMO_PAYMENT_RESERVATION_STATUS_UPDATE",
          entityType: "Reservation",
          entityId: current.reservationId,
          before: JSON.stringify({ status: current.reservation.status }),
          after: JSON.stringify({ status: nextReservationStatus, simulation: true }),
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: access.kind === "customer" ? access.userId : null,
        reservationId: current.reservationId,
        action: "DEMO_PAYMENT_STATUS_SIMULATED",
        entityType: "Payment",
        entityId: current.id,
        before: JSON.stringify({ status: current.status }),
        after: JSON.stringify({ status: updated.status, simulation: true }),
      },
    });

    return {
      duplicate: false,
      status: updated.status,
      reservationStatus: nextReservationStatus ?? current.reservation.status,
    };
  }, { isolationLevel: "Serializable", timeout: 10000 });
}
