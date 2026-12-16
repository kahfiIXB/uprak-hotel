import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { complaintCreateSchema } from "@/src/lib/hotel/validators";

export async function GET() {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF", "CUSTOMER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (auth.session.role === "CUSTOMER") {
    const customer = await prisma.customer.findUnique({ where: { userId: auth.session.sub }, select: { id: true } });
    if (!customer) return Response.json({ error: "Profil customer tidak ditemukan" }, { status: 404 });
    return Response.json(await prisma.complaint.findMany({
      where: { customerId: customer.id },
      include: { reservation: { select: { code: true } } },
      orderBy: { createdAt: "desc" },
    }));
  }
  return Response.json(await prisma.complaint.findMany({
    include: {
      customer: { select: { id: true, fullName: true, phone: true } },
      reservation: { select: { code: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["CUSTOMER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const parsed = complaintCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data komplain tidak valid" }, { status: 400 });
  const customer = await prisma.customer.findUnique({ where: { userId: auth.session.sub }, select: { id: true } });
  if (!customer) return Response.json({ error: "Profil customer tidak ditemukan" }, { status: 404 });

  if (parsed.data.reservationId) {
    const ownedReservation = await prisma.reservation.findFirst({
      where: { id: parsed.data.reservationId, customerId: customer.id },
      select: { id: true },
    });
    if (!ownedReservation) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
  }

  const complaint = await prisma.$transaction(async (tx) => {
    const created = await tx.complaint.create({
      data: {
        customerId: customer.id,
        reservationId: parsed.data.reservationId ?? null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: created.reservationId,
        action: "CREATE",
        entityType: "Complaint",
        entityId: created.id,
        after: JSON.stringify({ status: created.status }),
      },
    });
    return created;
  });
  return Response.json(complaint, { status: 201 });
}
