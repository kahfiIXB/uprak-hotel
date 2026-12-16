import { prisma } from "@/src/lib/prisma";
import { Prisma } from "@prisma/client";

type ReservationInput = {
  actorId?: string | null;
  customerId?: string;
  guestContact?: { fullName: string; email: string; phone: string };
  guestAccessTokenHash?: string;
  guestAccessExpiresAt?: Date;
  roomId?: string;
  roomTypeId?: string;
  allowCleaningRoom?: boolean;
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children?: number;
  specialRequest?: string;
  extraServices?: Array<{ id: string; quantity: number }>;
};

export class ReservationServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReservationServiceError";
  }
}

export function hasOverlappingStay(start: Date, end: Date) {
  return { checkIn: { lt: end }, checkOut: { gt: start } };
}

export async function createReservation(input: ReservationInput) {
  if (input.checkOut <= input.checkIn) {
    throw new ReservationServiceError("Tanggal check-out harus setelah check-in");
  }
  if (input.guestContact && (!input.guestAccessTokenHash || !input.guestAccessExpiresAt)) {
    throw new ReservationServiceError("Akses reservasi tamu tidak tersedia");
  }

  return prisma.$transaction(
    async (tx) => {
      let roomId = input.roomId;
      if (!roomId && input.roomTypeId) {
        const available = await tx.room.findFirst({
          where: {
            roomTypeId: input.roomTypeId,
            status: input.allowCleaningRoom ? { in: ["AVAILABLE", "CLEANING"] } : "AVAILABLE",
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

      if (!roomId) throw new ReservationServiceError("Kamar tidak tersedia untuk periode tersebut");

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
      if (conflict) throw new ReservationServiceError("Kamar sudah memiliki reservasi pada periode tersebut");

      const room = await tx.room.findUnique({
        where: { id: roomId },
        include: { roomType: true },
      });
      if (!room || (room.status !== "AVAILABLE" && !(input.allowCleaningRoom && room.status === "CLEANING"))) {
        throw new ReservationServiceError("Kamar tidak tersedia");
      }
      if (input.adults + (input.children ?? 0) > room.roomType.capacity) {
        throw new ReservationServiceError("Kapasitas kamar tidak mencukupi jumlah tamu");
      }

      const nights = Math.ceil((input.checkOut.getTime() - input.checkIn.getTime()) / 86400000);
      const selectedServices = input.extraServices ?? [];
      const extraServices = selectedServices.length
        ? await tx.extraService.findMany({
            where: { id: { in: selectedServices.map((service) => service.id) }, active: true },
            select: { id: true, price: true },
          })
        : [];
      if (extraServices.length !== selectedServices.length) {
        throw new ReservationServiceError("Satu atau beberapa layanan tambahan tidak tersedia");
      }
      const extraServiceTotal = selectedServices.reduce((total, selection) => {
        const service = extraServices.find((item) => item.id === selection.id);
        return total + (service?.price.toNumber() ?? 0) * selection.quantity;
      }, 0);
      const totalAmount = room.roomType.basePrice.toNumber() * nights + extraServiceTotal;
      let customerId = input.customerId;
      if (input.guestContact) {
        const customer = await tx.customer.create({
          data: input.guestContact,
          select: { id: true },
        });
        customerId = customer.id;
      }
      if (!customerId) throw new Error("Data customer reservasi tidak tersedia");

      const reservation = await tx.reservation.create({
        data: {
          code: `UH-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 90 + 10)}`,
          customerId,
          roomId,
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          adults: input.adults,
          children: input.children ?? 0,
          specialRequest: input.specialRequest,
          totalAmount,
          ...(selectedServices.length ? {
            extraServices: {
              create: selectedServices.map((selection) => {
                const service = extraServices.find((item) => item.id === selection.id);
                if (!service) throw new Error("Layanan tambahan tidak ditemukan");
                return {
                  quantity: selection.quantity,
                  unitPrice: service.price,
                  extraService: { connect: { id: service.id } },
                };
              }),
            },
          } : {}),
        },
        include: { customer: true, room: { include: { roomType: true } } },
      });
      if (input.guestAccessTokenHash && input.guestAccessExpiresAt) {
        await tx.guestReservationAccess.create({
          data: {
            reservationId: reservation.id,
            tokenHash: input.guestAccessTokenHash,
            expiresAt: input.guestAccessExpiresAt,
          },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: input.actorId ?? null,
          reservationId: reservation.id,
          action: "CREATE",
          entityType: "Reservation",
          entityId: reservation.id,
          after: JSON.stringify({
            code: reservation.code,
            status: reservation.status,
            guest: Boolean(input.guestContact),
          }),
        },
      });
      return reservation;
    },
    { isolationLevel: "Serializable", timeout: 10000 },
  );
}

export async function checkAvailability(roomTypeId: string, checkIn: Date, checkOut: Date) {
  const rooms = await prisma.room.findMany({
    where: {
      roomTypeId,
      status: "AVAILABLE",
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
