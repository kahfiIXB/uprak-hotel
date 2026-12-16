import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { customerSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";
import { hashPassword } from "@/src/lib/auth/password";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await prisma.customer.findMany({
    where: search ? { OR: [{ fullName: { contains: search } }, { phone: { contains: search } }, { user: { email: { contains: search } } }] } : undefined,
    include: { user: { select: { id: true, email: true, status: true } }, _count: { select: { reservations: true } } },
    orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const parsed = customerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  try {
    const { email, fullName, phone, identityType, identityNo, address } = parsed.data;
    const passwordHash = await hashPassword(crypto.randomUUID());
    const customer = await prisma.$transaction(async (tx) => {
      let user = await tx.user.findFirst({ where: { OR: [{ phone }, ...(email ? [{ email: email.toLowerCase() }] : [])] } });
      if (!user) {
        user = await tx.user.create({
          data: {
            name: fullName,
            email: (email ?? `${phone.replace(/\D/g, "")}@customer.local`).toLowerCase(),
            phone,
            passwordHash,
            role: "CUSTOMER",
            status: "ACTIVE",
          },
        });
      }
      return tx.customer.upsert({
        where: { userId: user.id },
        update: { fullName, phone, identityType, identityNo, address },
        create: { userId: user.id, fullName, phone, identityType, identityNo, address },
      });
    });
    return Response.json(customer, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nomor customer sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}
