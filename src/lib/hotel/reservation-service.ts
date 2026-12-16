import { prisma } from "@/src/lib/prisma";
import { Prisma } from "@prisma/client";

type ReservationInput = {
  customerId: string;
  roomId?: string;
  roomTypeId?: string;
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children?: number;
  specialRequest?: string;
};

export function hasOverlappingStay(start: Date, end: Date) {
  return { checkIn: { lt: end }, checkOut: { gt: start } };
}

export async function createReservation(input: ReservationInput) {
  if (input.checkOut <= input.checkIn) {
    throw new Error("Tanggal check-out harus setelah check-in");
  }

  return prisma.$transaction(
    async (tx) => {
      let roomId = input.roomId;
      if (!roomId && input.roomTypeId) {
        const available = await tx.room.findFirst({
          where: {
            roomTypeId: input.roomTypeId,
            status: { in: ["AVAILABLE", "CLEANING"] },
            reservations: {
              none: {
                status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
                ...hasOverlappingStay(input.checkIn, input.checkOut),
              },
            },
          },
          orderBy: { roomNumber: "asc" },
        });
        roomId = available?.id;
      }

      if (!roomId) throw new Error("Kamar tidak tersedia untuk periode tersebut");

      await tx.$queryRaw<[{ id: string }]>(
        Prisma.sql`SELECT id FROM Room WHERE id = ${roomId} FOR UPDATE`,
      );

      const conflict = await tx.reservation.findFirst({
        where: {
          roomId,
          status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
          ...hasOverlappingStay(input.checkIn, input.checkOut),
        },
      });
      if (conflict) throw new Error("Kamar sudah memiliki reservasi pada periode tersebut");

      const room = await tx.room.findUnique({
        where: { id: roomId },
        include: { roomType: true },
      });
      if (!room || room.status === "MAINTENANCE" || room.status === "OUT_OF_SERVICE") {
        throw new Error("Kamar tidak tersedia");
      }

      const nights = Math.ceil((input.checkOut.getTime() - input.checkIn.getTime()) / 86400000);
      const totalAmount = room.roomType.basePrice.toNumber() * nights;

      return tx.reservation.create({
        data: {
          code: `UH-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 90 + 10)}`,
          customerId: input.customerId,
          roomId,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          adults: input.adults,
          children: input.children ?? 0,
          specialRequest: input.specialRequest,
          totalAmount,
        },
        include: { customer: true, room: { include: { roomType: true } } },
      });
    },
    { isolationLevel: "Serializable", timeout: 10000 },
  );
}

export async function checkAvailability(roomTypeId: string, checkIn: Date, checkOut: Date) {
  const rooms = await prisma.room.findMany({
    where: {
      roomTypeId,
      status: { in: ["AVAILABLE", "CLEANING"] },
    },
    include: {
      reservations: {
        where: {
          status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
          ...hasOverlappingStay(checkIn, checkOut),
        },
        select: { id: true },
      },
    },
  });
  return rooms
    .filter((room) => room.reservations.length === 0)
    .map((room) => ({
      id: room.id,
      roomNumber: room.roomNumber,
      floor: room.floor,
      status: room.status,
      roomTypeId: room.roomTypeId,
    }));
}
