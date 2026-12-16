import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { HousekeepingManagement } from "@/src/components/dashboard/housekeeping-management";

export const instant = false;

export default async function HousekeepingPage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const [tasks, rooms] = await Promise.all([
    prisma.housekeeping.findMany({
      include: { room: { include: { roomType: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.room.findMany({
      where: { status: { in: ["AVAILABLE", "CLEANING"] } },
      select: { id: true, roomNumber: true, roomType: { select: { name: true } } },
      orderBy: { roomNumber: "asc" },
    }),
  ]);
  const activeRoomIds = new Set(
    tasks.filter((task) => task.status === "PENDING" || task.status === "IN_PROGRESS").map((task) => task.roomId),
  );
  const roomOptions = rooms.filter((room) => !activeRoomIds.has(room.id));
  return <HousekeepingManagement
    initialTasks={tasks.map((task) => ({
      id: task.id,
      roomId: task.roomId,
      status: task.status,
      notes: task.notes,
      assignedTo: task.assignedTo,
      createdAt: task.createdAt.toISOString(),
      room: {
        roomNumber: task.room.roomNumber,
        roomType: task.room.roomType,
      },
    }))}
    roomOptions={roomOptions}
  />;
}
