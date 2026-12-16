import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { paymentCreateSchema } from "@/src/lib/hotel/validators";
import { createMidtransSnap } from "@/src/lib/payments/midtrans";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await prisma.payment.findMany({
    where: search ? { OR: [{ orderId: { contains: search } }, { reservation: { code: { contains: search } } }] } : undefined,
    include: { reservation: { include: { customer: true } }, statusHistory: { orderBy: { createdAt: "desc" }, take: 5 } },
    orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const parsed = paymentCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  const reservation = await prisma.reservation.findUnique({
    where: { id: parsed.data.reservationId },
    include: { customer: { include: { user: true } } },
  });
  if (!reservation) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
  if (parsed.data.grossAmount !== reservation.totalAmount.toNumber()) {
    return Response.json({ error: "Nominal harus sesuai total reservasi" }, { status: 400 });
  }
  const payment = await prisma.$transaction(async (tx) => {
    const created = await tx.payment.create({
      data: {
        reservationId: parsed.data.reservationId,
        provider: parsed.data.provider,
        status: "PENDING",
        orderId: `UH-${Date.now()}-${reservation.code}`,
        grossAmount: parsed.data.grossAmount,
        paymentType: parsed.data.paymentType,
      },
    });
    await tx.paymentStatusHistory.create({
      data: { paymentId: created.id, status: "PENDING", source: "STAFF_CREATE" },
    });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: reservation.id,
        action: "CREATE_PAYMENT",
        entityType: "Payment",
        entityId: created.id,
        after: JSON.stringify({ status: "PENDING", grossAmount: parsed.data.grossAmount }),
      },
    });
    return created;
  });
  if (parsed.data.provider === "MIDTRANS") {
    const snap = await createMidtransSnap({
      orderId: payment.orderId,
      grossAmount: parsed.data.grossAmount,
      customerName: reservation.customer.fullName,
      customerEmail: reservation.customer.user.email,
      customerPhone: reservation.customer.phone,
    }).catch((error) => {
      throw error;
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: { snapToken: snap.snapToken },
    });
    return Response.json(
      { ...payment, snapToken: snap.snapToken, redirectUrl: snap.redirectUrl, mock: snap.mock },
      { status: 201 },
    );
  }
  return Response.json(payment, { status: 201 });
}
