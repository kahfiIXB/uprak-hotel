import { RoomTypeManagement } from "@/src/components/dashboard/room-type-management";
import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function RoomTypesPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const [roomTypes, facilities] = await Promise.all([
    prisma.roomType.findMany({
      include: {
        facilities: { include: { facility: { select: { id: true, name: true } } } },
        _count: { select: { rooms: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.facility.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <RoomTypeManagement
      facilities={facilities}
      initialRoomTypes={roomTypes.map((roomType) => ({
        id: roomType.id,
        name: roomType.name,
        description: roomType.description,
        basePrice: roomType.basePrice.toNumber(),
        capacity: roomType.capacity,
        sizeSqm: roomType.sizeSqm,
        facilities: roomType.facilities.map(({ facility }) => facility),
        _count: roomType._count,
      }))}
    />
  );
}
