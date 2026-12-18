import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { getSession } from "@/src/lib/auth/session";
import { paymentCreateSchema } from "@/src/lib/hotel/validators";
import { customerPaymentCreateSchema } from "@/src/lib/hotel/validators";
import {
  CustomerPaymentError,
  startManualReservationPayment,
} from "@/src/lib/payments/customer-payment";
import {
  getGuestReservationAccessToken,
  hasGuestReservationAccess,
} from "@/src/lib/hotel/guest-reservation-access";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await prisma.payment.findMany({
    where: search ? { OR: [{ orderId: { contains: search } }, { reservation: { code: { contains: search } } }] } : undefined,
    include: { reservation: { include: { customer: true } }, statusHistory: { orderBy: { createdAt: "desc" }, take: 5 } },
    orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  const body: unknown = await request.json().catch(() => null);
  const isCustomerPaymentRequest = !session
    || session.role === "CUSTOMER"
    || (typeof body === "object" && body !== null && "reservationId" in body && !("provider" in body));
  if (isCustomerPaymentRequest) {
    if (!isSameOrigin(request)) {
      return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
    }
    const parsedCustomerPayment = customerPaymentCreateSchema.safeParse(body);
    if (!parsedCustomerPayment.success) {
      return Response.json({ error: "Reservasi tidak valid" }, { status: 400 });
    }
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
    if (!paymentAccess) {
      return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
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
  const reservation = await prisma.reservation.findUnique({
    where: { id: parsed.data.reservationId },
    include: { customer: { include: { user: true } } },
  });
  if (!reservation) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
  if (parsed.data.grossAmount !== reservation.totalAmount.toNumber()) {
    return Response.json({ error: "Nominal harus sesuai total reservasi" }, { status: 400 });
  }
  const payment = await prisma.$transaction(async (tx) => {
    const created = await tx.payment.create({
      data: {
        reservationId: parsed.data.reservationId,
        provider: parsed.data.provider,
        status: "PENDING",
        orderId: `UH-${Date.now()}-${reservation.code}`,
        grossAmount: parsed.data.grossAmount,
        paymentType: parsed.data.paymentType,
      },
    });
    await tx.paymentStatusHistory.create({
      data: { paymentId: created.id, status: "PENDING", source: "STAFF_CREATE" },
    });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: reservation.id,
        action: "CREATE_PAYMENT",
        entityType: "Payment",
        entityId: created.id,
        after: JSON.stringify({ status: "PENDING", grossAmount: parsed.data.grossAmount }),
      },
    });
    return created;
  });
  return Response.json(payment, { status: 201 });
}
