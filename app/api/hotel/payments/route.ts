import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { getSession } from "@/src/lib/auth/session";
<<<<<<< HEAD
import {
  customerPaymentCreateSchema,
  paymentCreateSchema,
} from "@/src/lib/hotel/validators";
=======
import { paymentCreateSchema } from "@/src/lib/hotel/validators";
import { customerPaymentCreateSchema } from "@/src/lib/hotel/validators";
<<<<<<< HEAD
import {
  createMidtransSnap,
  getMidtransSandboxServerKey,
  getMidtransSnapFailureMessage,
} from "@/src/lib/payments/midtrans";
import {
  CustomerPaymentError,
  getCustomerReservationPaymentAccess,
  startReservationPayment,
} from "@/src/lib/payments/customer-payment";
=======
import { createMidtransSnap, getMidtransSandboxServerKey } from "@/src/lib/payments/midtrans";
>>>>>>> origin/main
import {
  CustomerPaymentError,
  startManualReservationPayment,
} from "@/src/lib/payments/customer-payment";
import {
  getGuestReservationAccessToken,
  hasGuestReservationAccess,
} from "@/src/lib/hotel/guest-reservation-access";
<<<<<<< HEAD
import { getBankTransferDetails } from "@/src/lib/payments/bank-transfer";
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await prisma.payment.findMany({
    where: search ? { OR: [{ orderId: { contains: search } }, { reservation: { code: { contains: search } } }] } : undefined,
    include: { reservation: { include: { customer: true } }, statusHistory: { orderBy: { createdAt: "desc" }, take: 5 } },
    orderBy: { createdAt: "desc" },
    take: 200,
  }));
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }
  const session = await getSession();
  const body: unknown = await request.json().catch(() => null);
  const isCustomerPaymentRequest = !session
    || session.role === "CUSTOMER"
    || (typeof body === "object" && body !== null && "reservationId" in body && !("provider" in body));
  if (isCustomerPaymentRequest) {
    const parsedCustomerPayment = customerPaymentCreateSchema.safeParse(body);
    if (!parsedCustomerPayment.success) {
      return Response.json({ error: "Reservasi tidak valid" }, { status: 400 });
    }
<<<<<<< HEAD
    const paymentAccess = await getCustomerReservationPaymentAccess(parsedCustomerPayment.data.reservationId);
=======
    const guestToken = await getGuestReservationAccessToken(parsedCustomerPayment.data.reservationId);
    const hasGuestAccess = guestToken
      ? await hasGuestReservationAccess(parsedCustomerPayment.data.reservationId)
      : false;
    if (!session && !hasGuestAccess) {
      return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
    }
    const paymentAccess = hasGuestAccess && guestToken
      ? { kind: "guest" as const, token: guestToken }
      : session?.role === "CUSTOMER"
        ? { kind: "customer" as const, userId: session.sub }
        : null;
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
    if (!paymentAccess) {
      return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
    }
    if (
      parsedCustomerPayment.data.provider === "TRANSFER"
      && !getBankTransferDetails()
    ) {
      return Response.json(
        { error: "Informasi rekening transfer belum tersedia. Silakan hubungi hotel." },
        { status: 503 },
      );
    }
    try {
      const payment = await startManualReservationPayment(
        parsedCustomerPayment.data.reservationId,
        paymentAccess,
        parsedCustomerPayment.data.provider,
        parsedCustomerPayment.data.paymentType,
      );
      return Response.json({
        payment: {
          id: payment.id,
          orderId: payment.orderId,
          status: payment.status,
          grossAmount: payment.grossAmount.toNumber(),
          paymentType: payment.paymentType,
          createdAt: payment.createdAt.toISOString(),
        },
      }, { status: 201 });
    } catch (error) {
      if (error instanceof CustomerPaymentError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      console.error("Customer manual payment initiation failed", error);
      return Response.json({ error: "Pembayaran belum dapat dicatat. Silakan coba kembali." }, { status: 500 });
    }
  }

  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const parsed = paymentCreateSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw(Prisma.sql`SELECT id FROM Reservation WHERE id = ${parsed.data.reservationId} FOR UPDATE`);
    const reservation = await tx.reservation.findUnique({
      where: { id: parsed.data.reservationId },
      select: { id: true, code: true, status: true, totalAmount: true },
    });
    if (!reservation) return { kind: "not_found" as const };
    if (!["PENDING", "CONFIRMED"].includes(reservation.status)) {
      return { kind: "invalid_reservation" as const };
    }

    const existing = await tx.payment.findFirst({
      where: { reservationId: reservation.id, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    if (existing) {
      return existing.provider === parsed.data.provider
        ? { kind: "payment" as const, payment: existing, reused: true }
        : { kind: "pending_payment" as const };
    }

    const payment = await tx.payment.create({
      data: {
        reservationId: reservation.id,
        provider: parsed.data.provider,
        status: "PENDING",
        orderId: `UH-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
        grossAmount: reservation.totalAmount,
        paymentType: parsed.data.paymentType,
      },
    });
    await tx.paymentStatusHistory.create({
      data: { paymentId: payment.id, status: "PENDING", source: "STAFF_CREATE" },
    });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: reservation.id,
        action: "CREATE_PAYMENT",
        entityType: "Payment",
        entityId: payment.id,
        after: JSON.stringify({ status: "PENDING", grossAmount: reservation.totalAmount.toNumber() }),
      },
    });
<<<<<<< HEAD
    return { kind: "payment" as const, payment, reused: false };
  }, { isolationLevel: "Serializable", timeout: 10000 });

  if (result.kind === "not_found") {
    return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
=======
    return created;
  });
  if (parsed.data.provider === "MIDTRANS") {
    try {
      const snap = await createMidtransSnap({
        orderId: payment.orderId,
        grossAmount: parsed.data.grossAmount,
        customerName: reservation.customer.fullName,
        customerEmail,
        customerPhone: reservation.customer.phone,
      });
      await prisma.payment.update({
        where: { id: payment.id },
        data: { snapToken: snap.snapToken },
      });
      return Response.json(
        { ...payment, snapToken: snap.snapToken, redirectUrl: snap.redirectUrl },
        { status: 201 },
      );
    } catch (error) {
      console.error("Staff Midtrans payment initiation failed", error);
<<<<<<< HEAD
      return Response.json({ error: getMidtransSnapFailureMessage(error) }, { status: 502 });
=======
      return Response.json({ error: "Pembayaran Midtrans Sandbox belum dapat dimulai." }, { status: 502 });
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
    }
>>>>>>> origin/main
  }
  if (result.kind === "invalid_reservation") {
    return Response.json({ error: "Reservasi tidak dapat menerima pembayaran baru" }, { status: 409 });
  }
  if (result.kind === "pending_payment") {
    return Response.json({ error: "Masih ada pembayaran tertunda dengan metode lain" }, { status: 409 });
  }
  return Response.json({
    ...result.payment,
    grossAmount: result.payment.grossAmount.toNumber(),
  }, { status: result.reused ? 200 : 201 });
}
