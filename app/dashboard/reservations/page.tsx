import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { ReservationManagement } from "@/src/components/dashboard/reservation-management";

export const instant = false;

export default async function ReservationsPage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const [reservations, customers, roomTypes] = await Promise.all([
    prisma.reservation.findMany({
      include: {
        customer: { select: { id: true, fullName: true, phone: true } },
        room: { include: { roomType: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.customer.findMany({
      select: { id: true, fullName: true, phone: true },
      orderBy: { fullName: "asc" },
    }),
    prisma.roomType.findMany({
      select: { id: true, name: true, capacity: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return <ReservationManagement
    initialReservations={reservations.map((reservation) => ({
      id: reservation.id,
      code: reservation.code,
      status: reservation.status,
      checkIn: reservation.checkIn.toISOString(),
      checkOut: reservation.checkOut.toISOString(),
      adults: reservation.adults,
      children: reservation.children,
      totalAmount: reservation.totalAmount.toNumber(),
      specialRequest: reservation.specialRequest,
      customer: reservation.customer,
      room: reservation.room ? {
        roomNumber: reservation.room.roomNumber,
        roomType: reservation.room.roomType,
      } : null,
    }))}
    customers={customers}
    roomTypes={roomTypes}
  />;
}
