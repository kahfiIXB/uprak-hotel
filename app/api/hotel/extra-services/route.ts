import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { extraServiceSchema } from "@/src/lib/hotel/validators";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF", "CUSTOMER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search")?.trim();
  const where = {
    ...(auth.session.role === "CUSTOMER" ? { active: true as const } : {}),
    ...(search ? { name: { contains: search } } : {}),
  };
  if (auth.session.role === "CUSTOMER") {
    return Response.json(await prisma.extraService.findMany({
      where,
      select: { id: true, name: true, description: true, price: true },
      orderBy: { name: "asc" },
    }));
  }
  return Response.json(await prisma.extraService.findMany({
    where,
    include: { _count: { select: { reservations: true } } },
    orderBy: { name: "asc" },
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const parsed = extraServiceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  try {
    const service = await prisma.$transaction(async (tx) => {
      const created = await tx.extraService.create({
        data: { ...parsed.data, active: parsed.data.active ?? true },
      });
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          action: "CREATE",
          entityType: "ExtraService",
          entityId: created.id,
          after: JSON.stringify({ name: created.name, price: created.price.toNumber(), active: created.active }),
        },
      });
      return created;
    });
    return Response.json(service, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nama layanan sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}
