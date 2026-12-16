import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { RoomManagement } from "@/src/components/dashboard/room-management";

export const instant = false;

export default async function RoomsPage() {
  const session = await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const [rooms, roomTypes] = await Promise.all([
    prisma.room.findMany({
      include: { roomType: { select: { id: true, name: true } } },
      orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
    }),
    prisma.roomType.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <RoomManagement
      canManage={session.role === "ADMIN" || session.role === "MANAGER"}
      roomTypes={roomTypes}
      initialRooms={rooms.map((room) => ({
        id: room.id,
        roomNumber: room.roomNumber,
        floor: room.floor,
        status: room.status,
        roomTypeId: room.roomTypeId,
        roomType: room.roomType,
      }))}
    />
  );
}
