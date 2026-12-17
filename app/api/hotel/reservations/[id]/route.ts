import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { getSession } from "@/src/lib/auth/session";
import { hasGuestReservationAccess } from "@/src/lib/hotel/guest-reservation-access";
import { reservationStatusSchema } from "@/src/lib/hotel/validators";
import type { ReservationStatus } from "@prisma/client";

const customerReservationDetailSelect = {
  id: true,
  code: true,
  status: true,
  checkIn: true,
  checkOut: true,
  adults: true,
  children: true,
  totalAmount: true,
  createdAt: true,
  specialRequest: true,
  cancelledAt: true,
  room: {
    select: {
      roomNumber: true,
      roomType: { select: { name: true } },
    },
  },
  payments: {
<<<<<<< HEAD
    where: { provider: { in: ["MIDTRANS", "DEMO"] } },
=======
    where: { provider: "MIDTRANS" },
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderId: true,
<<<<<<< HEAD
      provider: true,
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      status: true,
      grossAmount: true,
      paymentType: true,
      createdAt: true,
      expiresAt: true,
      paidAt: true,
    },
  },
} satisfies Prisma.ReservationSelect;

type CustomerReservationDetailResult = Prisma.ReservationGetPayload<{
  select: typeof customerReservationDetailSelect;
}>;

function serializeCustomerReservation(reservation: CustomerReservationDetailResult) {
  return {
    ...reservation,
    checkIn: reservation.checkIn.toISOString(),
    checkOut: reservation.checkOut.toISOString(),
    createdAt: reservation.createdAt.toISOString(),
    cancelledAt: reservation.cancelledAt?.toISOString() ?? null,
    totalAmount: reservation.totalAmount.toNumber(),
    payments: reservation.payments.map((payment) => ({
      ...payment,
      grossAmount: payment.grossAmount.toNumber(),
      createdAt: payment.createdAt.toISOString(),
      expiresAt: payment.expiresAt?.toISOString() ?? null,
      paidAt: payment.paidAt?.toISOString() ?? null,
    })),
  };
}

const allowedStatusTransitions: Record<ReservationStatus, ReservationStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED", "NO_SHOW"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED", "NO_SHOW"],
  CHECKED_IN: ["CHECKED_OUT"],
  CHECKED_OUT: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = reservationStatusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Status reservasi tidak valid" }, { status: 400 });
  const result = await prisma.$transaction(async (tx) => {
    const before = await tx.reservation.findUnique({ where: { id } });
    if (!before) throw new Error("Reservasi tidak ditemukan");
    if (
      before.status !== parsed.data.status &&
      !allowedStatusTransitions[before.status].includes(parsed.data.status)
    ) {
      return { ok: false as const };
    }
    if (before.status === parsed.data.status) {
      return { ok: true as const, reservation: before };
    }
    const reservation = await tx.reservation.update({
      where: { id },
      data: {
        status: parsed.data.status,
        cancelledAt: parsed.data.status === "CANCELLED" ? new Date() : before.cancelledAt,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: id,
        action: "UPDATE_STATUS",
        entityType: "Reservation",
        entityId: id,
        before: JSON.stringify({ status: before.status }),
        after: JSON.stringify({ status: reservation.status }),
      },
    });
    return { ok: true as const, reservation };
  });
  if (!result.ok) {
    return Response.json({ error: "Transisi status reservasi tidak valid" }, { status: 409 });
  }
  return Response.json(result.reservation);
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const session = await getSession();

  if (!session) {
    if (!(await hasGuestReservationAccess(id))) {
      return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
    }
    const reservation = await prisma.reservation.findUnique({
      where: { id },
      select: customerReservationDetailSelect,
    });
    if (!reservation) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
    return Response.json(serializeCustomerReservation(reservation));
  }

  if (session.role === "CUSTOMER") {
    const customer = await prisma.customer.findUnique({
      where: { userId: session.sub },
      select: { id: true },
    });

    let reservation = customer
      ? await prisma.reservation.findFirst({
        where: { id, customerId: customer.id },
        select: customerReservationDetailSelect,
      })
      : null;
    if (!reservation && await hasGuestReservationAccess(id)) {
      reservation = await prisma.reservation.findUnique({
        where: { id },
        select: customerReservationDetailSelect,
      });
    }
    if (!reservation) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
    return Response.json(serializeCustomerReservation(reservation));
  }

  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const reservation = await prisma.reservation.findUnique({
    where: { id },
    include: { customer: true, room: { include: { roomType: true } }, payments: true },
  });
  if (!reservation) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
  return Response.json(reservation);
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  return Response.json(await prisma.$transaction(async (tx) => {
    const before = await tx.reservation.findUnique({ where: { id } });
    if (!before) throw new Error("Reservasi tidak ditemukan");
    const reservation = await tx.reservation.update({
      where: { id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: id,
        action: "CANCEL",
        entityType: "Reservation",
        entityId: id,
        before: JSON.stringify({ status: before.status }),
        after: JSON.stringify({ status: "CANCELLED" }),
      },
    });
    return reservation;
  }));
}
