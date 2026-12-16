import { NextRequest } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { requireApiRole } from "@/src/lib/api/authorization";
import { isSameOrigin } from "@/src/lib/auth/security";
import { getSession } from "@/src/lib/auth/session";
import { hasGuestReservationAccess } from "@/src/lib/hotel/guest-reservation-access";
import { fetchMidtransStatus } from "@/src/lib/payments/midtrans";
import {
  PaymentNotificationError,
  processMidtransNotification,
} from "@/src/lib/payments/process-notification";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderId: string }> },
) {
  const session = await getSession();
  if ((!session || session.role === "CUSTOMER") && !isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }
  if (session && session.role !== "CUSTOMER") {
    const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
    if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  }
  const { orderId } = await context.params;
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    include: { reservation: { include: { customer: { select: { userId: true } } } } },
  });
  if (!payment) return Response.json({ error: "Pembayaran tidak ditemukan" }, { status: 404 });
  if (payment.provider !== "MIDTRANS") {
    return Response.json({ error: "Pembayaran ini bukan transaksi Midtrans" }, { status: 409 });
  }
  const isCustomerOwner = session?.role === "CUSTOMER"
    && payment.reservation.customer.userId === session.sub;
  if (!session && !(await hasGuestReservationAccess(payment.reservation.id))) {
    return Response.json({ error: "Pembayaran tidak ditemukan" }, { status: 404 });
  }
  if (session?.role === "CUSTOMER" && !isCustomerOwner && !(await hasGuestReservationAccess(payment.reservation.id))) {
    return Response.json({ error: "Pembayaran tidak ditemukan" }, { status: 404 });
  }

  try {
    const status = await fetchMidtransStatus(orderId);
    if (status.order_id !== orderId) {
      return Response.json({ error: "Order ID Midtrans tidak sesuai" }, { status: 409 });
    }
    const result = await processMidtransNotification(status, "STATUS_CHECK");
    return Response.json({ success: true, ...result });
  } catch (error) {
    if (error instanceof PaymentNotificationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Midtrans status refresh failed", error);
    return Response.json({ error: "Status pembayaran belum dapat diverifikasi. Silakan coba kembali." }, { status: 502 });
  }
}
