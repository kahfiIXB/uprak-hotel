import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { reservationCreateSchema } from "@/src/lib/hotel/validators";
import { createReservation } from "@/src/lib/hotel/reservation-service";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await prisma.reservation.findMany({
    where: search ? { OR: [{ code: { contains: search } }, { customer: { fullName: { contains: search } } }] } : undefined,
    include: { customer: true, room: { include: { roomType: true } }, payments: true },
    orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const parsed = reservationCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  try {
    const reservation = await createReservation({
      ...parsed.data,
      checkIn: new Date(parsed.data.checkIn),
      checkOut: new Date(parsed.data.checkOut),
    });
    await prisma.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: reservation.id,
        action: "CREATE",
        entityType: "Reservation",
        entityId: reservation.id,
        after: JSON.stringify({ code: reservation.code, status: reservation.status }),
      },
    });
    return Response.json(reservation, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Reservasi gagal dibuat" }, { status: 409 });
  }
}
