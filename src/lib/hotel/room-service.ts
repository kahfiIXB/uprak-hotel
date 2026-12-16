import { prisma } from "@/src/lib/prisma";

export async function listRooms(search?: string) {
  return prisma.room.findMany({
    where: search
      ? {
          OR: [
            { roomNumber: { contains: search } },
            { roomType: { name: { contains: search } } },
          ],
        }
      : undefined,
    include: { roomType: true },
    orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
  });
}

export async function listRoomTypes() {
  return prisma.roomType.findMany({
    include: { facilities: { include: { facility: true } }, _count: { select: { rooms: true } } },
    orderBy: { name: "asc" },
  });
}
