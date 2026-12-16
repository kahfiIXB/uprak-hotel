import { Prisma } from "@prisma/client";
import {
  fetchMidtransStatus,
  getMidtransSandboxServerKey,
  midtransNotificationSchema,
  verifyMidtransSignature,
} from "@/src/lib/payments/midtrans";
import {
  PaymentNotificationError,
  processMidtransNotification,
} from "@/src/lib/payments/process-notification";

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 16384) {
    return Response.json({ error: "Notifikasi terlalu besar" }, { status: 413 });
  }
  const raw = await request.text();
  if (raw.length > 16384) return Response.json({ error: "Notifikasi terlalu besar" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "JSON tidak valid" }, { status: 400 });
  }

  const parsed = midtransNotificationSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Notifikasi tidak valid" }, { status: 400 });
  }

  try {
    getMidtransSandboxServerKey();
  } catch (error) {
    console.error("Midtrans Sandbox webhook is not configured", error);
    return Response.json({ error: "Konfigurasi Midtrans Sandbox belum siap" }, { status: 503 });
  }

  const notification = parsed.data;
  if (!verifyMidtransSignature(notification)) {
    return Response.json({ error: "Signature tidak valid" }, { status: 403 });
  }

  let verified: Awaited<ReturnType<typeof fetchMidtransStatus>>;
  try {
    verified = await fetchMidtransStatus(notification.order_id);
  } catch (error) {
    console.error("Midtrans webhook status verification failed", error);
    return Response.json({ error: "Verifikasi status Midtrans gagal; notifikasi dapat dicoba kembali" }, { status: 503 });
  }
  if (
    verified.order_id !== notification.order_id ||
    !new Prisma.Decimal(verified.gross_amount).equals(new Prisma.Decimal(notification.gross_amount))
  ) {
    return Response.json({ error: "Order atau nominal Midtrans tidak konsisten" }, { status: 409 });
  }

  try {
    const result = await processMidtransNotification(verified, "WEBHOOK");
    return Response.json({ success: true, ...result });
  } catch (error) {
    if (error instanceof PaymentNotificationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Midtrans webhook processing failed", error);
    return Response.json({ error: "Notifikasi belum dapat diproses" }, { status: 500 });
  }
}
