import { NextRequest } from "next/server";
import { getSession } from "@/src/lib/auth/session";
import { isSameOrigin } from "@/src/lib/auth/security";
import { demoPaymentOutcomeSchema } from "@/src/lib/hotel/validators";
import {
  CustomerPaymentError,
  getCustomerReservationPaymentAccess,
} from "@/src/lib/payments/customer-payment";
import {
  getDemoPaymentReservationId,
  isDemoPaymentEnabled,
  simulateDemoPaymentOutcome,
} from "@/src/lib/payments/demo-payment";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ orderId: string }> },
) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }
  if (!isDemoPaymentEnabled()) {
    return Response.json({ error: "Pembayaran demo sedang dinonaktifkan." }, { status: 503 });
  }

  const session = await getSession();
  if (session && session.role !== "CUSTOMER") {
    return Response.json({ error: "Akses pembayaran customer diperlukan" }, { status: 403 });
  }
  const parsed = demoPaymentOutcomeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Hasil simulasi tidak valid" }, { status: 400 });
  }
  const { orderId } = await context.params;

  try {
    const reservationId = await getDemoPaymentReservationId(orderId);
    if (!reservationId) {
      return Response.json({ error: "Pembayaran demo tidak ditemukan" }, { status: 404 });
    }
    const access = await getCustomerReservationPaymentAccess(reservationId);
    if (!access) return Response.json({ error: "Pembayaran demo tidak ditemukan" }, { status: 404 });
    return Response.json(await simulateDemoPaymentOutcome(orderId, parsed.data.outcome, access));
  } catch (error) {
    if (error instanceof CustomerPaymentError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Demo payment simulation failed", error);
    return Response.json({ error: "Status simulasi belum dapat diperbarui. Silakan coba kembali." }, { status: 500 });
  }
}
