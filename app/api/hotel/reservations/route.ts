import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { getSession } from "@/src/lib/auth/session";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
import {
  customerBookingSchema,
  guestBookingSchema,
  reservationCreateSchema,
} from "@/src/lib/hotel/validators";
import {
  createReservation,
  ReservationServiceError,
} from "@/src/lib/hotel/reservation-service";
import {
  createGuestReservationAccess,
  guestReservationAccessMaxAge,
  guestReservationCookieName,
} from "@/src/lib/hotel/guest-reservation-access";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF", "CUSTOMER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (auth.session.role === "CUSTOMER") {
    const customer = await prisma.customer.findUnique({
      where: { userId: auth.session.sub },
      select: { id: true },
    });
    if (!customer) return Response.json({ error: "Profil customer tidak ditemukan" }, { status: 404 });

    const reservations = await prisma.reservation.findMany({
      where: { customerId: customer.id },
      select: {
        id: true,
        code: true,
        status: true,
        checkIn: true,
        checkOut: true,
        adults: true,
        children: true,
        totalAmount: true,
        createdAt: true,
        room: {
          select: {
            roomNumber: true,
            roomType: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(reservations.map((reservation) => ({
      ...reservation,
      checkIn: reservation.checkIn.toISOString(),
      checkOut: reservation.checkOut.toISOString(),
      createdAt: reservation.createdAt.toISOString(),
      totalAmount: reservation.totalAmount.toNumber(),
    })));
  }

  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await prisma.reservation.findMany({
    where: search ? { OR: [{ code: { contains: search } }, { customer: { fullName: { contains: search } } }] } : undefined,
    include: { customer: true, room: { include: { roomType: true } }, payments: true },
    orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }

  const session = await getSession();
  const body: unknown = await request.json().catch(() => null);
  const isGuestPayload = typeof body === "object"
    && body !== null
    && "fullName" in body
    && "email" in body
    && "phone" in body;
  let booking:
    | { mode: "customer"; data: ReturnType<typeof customerBookingSchema.parse> }
    | { mode: "guest"; data: ReturnType<typeof guestBookingSchema.parse> }
    | { mode: "staff"; data: ReturnType<typeof reservationCreateSchema.parse> };
  if (session?.role === "CUSTOMER") {
    const parsed = customerBookingSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
    booking = { mode: "customer", data: parsed.data };
  } else if (isGuestPayload || !session) {
    const parsed = guestBookingSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
    booking = { mode: "guest", data: parsed.data };
  } else {
    const parsed = reservationCreateSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
    booking = { mode: "staff", data: parsed.data };
  }

  let customerId = booking.mode === "staff" ? booking.data.customerId : undefined;
  if (booking.mode === "customer" && session?.role === "CUSTOMER") {
    const customer = await prisma.customer.findUnique({
      where: { userId: session.sub },
      select: { id: true },
    });
    if (!customer) return Response.json({ error: "Profil customer tidak ditemukan" }, { status: 404 });
    customerId = customer.id;
  }

  if (booking.mode === "guest" || booking.mode === "customer") {
    if (booking.data.checkIn.slice(0, 10) < getHotelLocalDateString()) {
      return Response.json({ error: "Tanggal check-in tidak boleh sebelum hari ini" }, { status: 400 });
    }
  }

  if (booking.mode === "guest") {
    const recentGuestReservations = await prisma.reservation.count({
      where: {
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
        customer: {
          is: {
            userId: null,
            OR: [
              { email: booking.data.email },
              { phone: booking.data.phone },
            ],
          },
        },
      },
    });
    if (recentGuestReservations >= 3) {
      return Response.json(
        { error: "Terlalu banyak percobaan booking. Silakan coba lagi beberapa saat." },
        { status: 429 },
      );
    }
  }

  const guestAccess = booking.mode === "guest"
    ? createGuestReservationAccess(new Date(booking.data.checkOut))
    : null;
  try {
    const reservation = await createReservation({
      actorId: session?.sub ?? null,
      customerId,
      ...(booking.mode === "guest" ? {
        guestContact: {
          fullName: booking.data.fullName,
          email: booking.data.email,
          phone: booking.data.phone,
        },
        guestAccessTokenHash: guestAccess?.tokenHash,
        guestAccessExpiresAt: guestAccess?.expiresAt,
      } : {}),
      roomId: booking.data.roomId,
      roomTypeId: "roomTypeId" in booking.data ? booking.data.roomTypeId : undefined,
      allowCleaningRoom: booking.mode === "staff",
      checkIn: new Date(booking.data.checkIn),
      checkOut: new Date(booking.data.checkOut),
      adults: booking.data.adults,
      children: booking.data.children,
      specialRequest: booking.data.specialRequest,
      extraServices: booking.data.extraServices,
    });
    const response = NextResponse.json({
      id: reservation.id,
      code: reservation.code,
      status: reservation.status,
      totalAmount: reservation.totalAmount.toNumber(),
    }, { status: 201 });
    if (guestAccess) {
      response.cookies.set(guestReservationCookieName(reservation.id), guestAccess.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: guestReservationAccessMaxAge(guestAccess.expiresAt),
      });
    }
    return response;
  } catch (error) {
    if (error instanceof ReservationServiceError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return Response.json(
        { error: "Kamar baru saja dipesan. Silakan cari ketersediaan kembali." },
        { status: 409 },
      );
    }
    console.error("Reservation creation failed", error);
    return Response.json({ error: "Reservasi belum dapat dibuat. Silakan coba kembali." }, { status: 500 });
  }
}
