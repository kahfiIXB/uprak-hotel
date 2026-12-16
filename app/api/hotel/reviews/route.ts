import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { reviewCreateSchema } from "@/src/lib/hotel/validators";

export async function GET() {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "CUSTOMER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (auth.session.role === "CUSTOMER") {
    const customer = await prisma.customer.findUnique({ where: { userId: auth.session.sub }, select: { id: true } });
    if (!customer) return Response.json({ error: "Profil customer tidak ditemukan" }, { status: 404 });
    return Response.json(await prisma.review.findMany({
      where: { customerId: customer.id },
      include: { reservation: { select: { code: true } } },
      orderBy: { createdAt: "desc" },
    }));
  }
  return Response.json(await prisma.review.findMany({
    include: {
      customer: { select: { fullName: true } },
      reservation: { select: { code: true, checkOut: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["CUSTOMER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const parsed = reviewCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Ulasan tidak valid" }, { status: 400 });
  const customer = await prisma.customer.findUnique({ where: { userId: auth.session.sub }, select: { id: true } });
  if (!customer) return Response.json({ error: "Profil customer tidak ditemukan" }, { status: 404 });
  const reservation = await prisma.reservation.findFirst({
    where: { id: parsed.data.reservationId, customerId: customer.id },
    select: { id: true, status: true },
  });
  if (!reservation) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });
  if (reservation.status !== "CHECKED_OUT") {
    return Response.json({ error: "Ulasan dapat diberikan setelah reservasi selesai" }, { status: 409 });
  }
  try {
    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          customerId: customer.id,
          reservationId: reservation.id,
          rating: parsed.data.rating,
          comment: parsed.data.comment ?? null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          reservationId: reservation.id,
          action: "CREATE",
          entityType: "Review",
          entityId: created.id,
          after: JSON.stringify({ rating: created.rating, published: created.published }),
        },
      });
      return created;
    });
    return Response.json(review, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Reservasi ini sudah memiliki ulasan" }, { status: 409 });
    }
    throw error;
  }
}
