import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { customerSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";
import { hashPassword } from "@/src/lib/auth/password";
import { isSameOrigin } from "@/src/lib/auth/security";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  return Response.json(await prisma.customer.findMany({
    where: search ? {
      OR: [
        { fullName: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
        { user: { is: { email: { contains: search } } } },
      ],
    } : undefined,
    include: { user: { select: { id: true, email: true, status: true } }, _count: { select: { reservations: true } } },
    orderBy: { createdAt: "desc" },
  }));
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  if (!isSameOrigin(request)) return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  const parsed = customerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  try {
    const { email, fullName, phone, identityType, identityNo, address } = parsed.data;
    const customer = await prisma.$transaction(async (tx) => {
      const [userByPhone, userByEmail] = await Promise.all([
        tx.user.findUnique({ where: { phone } }),
        email ? tx.user.findUnique({ where: { email: email.toLowerCase() } }) : Promise.resolve(null),
      ]);
      if (userByPhone && userByEmail && userByPhone.id !== userByEmail.id) {
        throw new Error("Nomor telepon dan email sudah terkait dengan akun berbeda");
      }
      let user = userByPhone ?? userByEmail;
      if (user && (user.role !== "CUSTOMER" || user.status !== "ACTIVE")) {
        throw new Error("Email atau telepon sudah digunakan oleh akun yang tidak dapat dijadikan customer");
      }
      if (user && await tx.customer.findUnique({ where: { userId: user.id }, select: { id: true } })) {
        throw new Error("Akun tersebut sudah memiliki profil customer");
      }
      if (!user) {
        const passwordHash = await hashPassword(crypto.randomUUID());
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
      const created = await tx.customer.create({
        data: {
          userId: user.id,
          email: user.email,
          fullName,
          phone,
          identityType,
          identityNo,
          address,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: auth.session.sub,
          action: "CREATE",
          entityType: "Customer",
          entityId: created.id,
          after: JSON.stringify({ fullName: created.fullName, phone: created.phone }),
        },
      });
      return created;
    });
    return Response.json(customer, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Nomor telepon dan email sudah terkait dengan akun berbeda") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error && error.message === "Email atau telepon sudah digunakan oleh akun yang tidak dapat dijadikan customer") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Error && error.message === "Akun tersebut sudah memiliki profil customer") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Nomor customer sudah digunakan" }, { status: 409 });
    }
    throw error;
  }
}
