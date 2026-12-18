import { NextRequest } from "next/server";
import { getSession } from "@/src/lib/auth/session";
import { isSameOrigin } from "@/src/lib/auth/security";
import { demoPaymentCreateSchema } from "@/src/lib/hotel/validators";
import {
  CustomerPaymentError,
  getCustomerReservationPaymentAccess,
} from "@/src/lib/payments/customer-payment";
import { createDemoPayment, isDemoPaymentEnabled } from "@/src/lib/payments/demo-payment";

export async function POST(request: NextRequest) {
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
  const body: unknown = await request.json().catch(() => null);
  const parsed = demoPaymentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Data pembayaran demo tidak valid" }, { status: 400 });
  }
  const access = await getCustomerReservationPaymentAccess(parsed.data.reservationId);
  if (!access) return Response.json({ error: "Reservasi tidak ditemukan" }, { status: 404 });

  try {
    const payment = await createDemoPayment(
      parsed.data.reservationId,
      parsed.data.paymentType,
      access,
    );
    return Response.json({
      payment,
      checkoutUrl: `/demo-pay/${encodeURIComponent(payment.orderId)}`,
    }, { status: payment.reused ? 200 : 201 });
  } catch (error) {
    if (error instanceof CustomerPaymentError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Demo payment creation failed", error);
    return Response.json({ error: "Pembayaran demo belum dapat dibuat. Silakan coba kembali." }, { status: 500 });
  }
}
