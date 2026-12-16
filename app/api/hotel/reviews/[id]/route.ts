import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { reviewPublishSchema } from "@/src/lib/hotel/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const { id } = await context.params;
  const parsed = reviewPublishSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Status publikasi tidak valid" }, { status: 400 });
  const before = await prisma.review.findUnique({ where: { id }, select: { id: true, published: true, reservationId: true } });
  if (!before) return Response.json({ error: "Ulasan tidak ditemukan" }, { status: 404 });
  const review = await prisma.$transaction(async (tx) => {
    const updated = await tx.review.update({ where: { id }, data: { published: parsed.data.published } });
    await tx.auditLog.create({
      data: {
        actorId: auth.session.sub,
        reservationId: updated.reservationId,
        action: "PUBLISH_REVIEW",
        entityType: "Review",
        entityId: id,
        before: JSON.stringify({ published: before.published }),
        after: JSON.stringify({ published: updated.published }),
      },
    });
    return updated;
  });
  return Response.json(review);
}
