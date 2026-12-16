import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { customerSchema } from "@/src/lib/hotel/validators";
import { requireApiRole } from "@/src/lib/api/authorization";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = customerSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  return Response.json(await prisma.customer.update({ where: { id }, data: parsed.data }));
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiRole(["ADMIN", "MANAGER"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const reservations = await prisma.reservation.count({ where: { customerId: id } });
  if (reservations > 0) return Response.json({ error: "Customer memiliki riwayat reservasi dan tidak dapat dihapus" }, { status: 409 });
  await prisma.customer.delete({ where: { id } });
  return Response.json({ success: true });
}
