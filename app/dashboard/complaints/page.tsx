import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { ComplaintManagement } from "@/src/components/dashboard/complaint-management";

export const instant = false;

export default async function ComplaintsPage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const complaints = await prisma.complaint.findMany({
    include: {
      customer: { select: { fullName: true, phone: true } },
      reservation: { select: { code: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return <ComplaintManagement initialComplaints={complaints.map((complaint) => ({
    id: complaint.id,
    subject: complaint.subject,
    message: complaint.message,
    status: complaint.status,
    resolution: complaint.resolution,
    createdAt: complaint.createdAt.toISOString(),
    customer: complaint.customer,
    reservation: complaint.reservation,
  }))} />;
}
