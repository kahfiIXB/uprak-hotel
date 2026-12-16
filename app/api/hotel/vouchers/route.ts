import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { voucherCreateSchema } from "@/src/lib/hotel/validators";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search")?.trim();
  return Response.json(await prisma.voucher.findMany({
    where: search ? { code: { contains: search.toUpperCase() } } : undefined,
    orderBy: { startsAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const parsed = voucherCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data voucher tidak valid" }, { status: 400 });
  try {
    const { startsAt, expiresAt, ...data } = parsed.data;
    const voucher = await prisma.voucher.create({
      data: {
        ...data,
        startsAt: new Date(startsAt),
        expiresAt: new Date(expiresAt),
        usedCount: 0,
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: auth.session.sub,
        action: "CREATE",
        entityType: "Voucher",
        entityId: voucher.id,
        after: JSON.stringify({ code: voucher.code, discountType: voucher.discountType, active: voucher.active }),
      },
    });
    return Response.json(voucher, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Kode voucher sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}
