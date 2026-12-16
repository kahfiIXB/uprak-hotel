import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { reservationStatusSchema } from "@/src/lib/hotel/validators";
import type { ReservationStatus } from "@prisma/client";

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

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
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
