import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { ExtraServiceManagement } from "@/src/components/dashboard/extra-service-management";

export const instant = false;

export default async function ExtraServicesPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const services = await prisma.extraService.findMany({
    include: { _count: { select: { reservations: true } } },
    orderBy: { name: "asc" },
  });
  return <ExtraServiceManagement initialServices={services.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    price: service.price.toNumber(),
    active: service.active,
    reservationCount: service._count.reservations,
  }))} />;
}
