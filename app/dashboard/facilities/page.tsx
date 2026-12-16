import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { FacilityManagement } from "@/src/components/dashboard/facility-management";

export const instant = false;

export default async function FacilitiesPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const facilities = await prisma.facility.findMany({
    include: { _count: { select: { roomTypes: true } } },
    orderBy: { name: "asc" },
  });
  return <FacilityManagement initialFacilities={facilities} />;
}
