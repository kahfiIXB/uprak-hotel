import { z } from "zod";
import {
  fetchMidtransStatus,
  isMidtransMockMode,
  verifyMidtransSignature,
  type MidtransNotification,
} from "@/src/lib/payments/midtrans";
import { processMidtransNotification } from "@/src/lib/payments/process-notification";

const notificationSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().regex(/^\d+(?:\.\d{1,2})?$/),
  signature_key: z.string().min(1),
  transaction_id: z.string().optional(),
  transaction_status: z.enum([
    "pending",
    "capture",
    "settlement",
    "deny",
    "cancel",
    "expire",
    "refund",
  ]),
  fraud_status: z.enum(["accept", "deny", "challenge"]).optional(),
  payment_type: z.string().optional(),
});

export async function POST(request: Request) {
  const raw = await request.text();
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "JSON tidak valid" }, { status: 400 });
  }

  const parsed = notificationSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Notifikasi tidak valid" }, { status: 400 });
  }

  const notification = parsed.data as MidtransNotification;
  if (!isMidtransMockMode()) {
    if (!verifyMidtransSignature(notification)) {
      return Response.json({ error: "Signature tidak valid" }, { status: 403 });
    }
    try {
      const verified = await fetchMidtransStatus(notification.order_id);
      if (
        verified.order_id !== notification.order_id ||
        verified.status_code !== notification.status_code ||
        verified.gross_amount !== notification.gross_amount ||
        verified.transaction_status !== notification.transaction_status
      ) {
        return Response.json({ error: "Status Midtrans tidak konsisten" }, { status: 409 });
      }
      notification.transaction_id = verified.transaction_id ?? notification.transaction_id;
      notification.payment_type = verified.payment_type ?? notification.payment_type;
      notification.fraud_status = verified.fraud_status ?? notification.fraud_status;
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Verifikasi status gagal" }, { status: 502 });
    }
  } else if (!verifyMidtransSignature(notification)) {
    return Response.json({ error: "Signature mock tidak valid" }, { status: 403 });
  }

  try {
    const result = await processMidtransNotification(notification, "WEBHOOK");
    return Response.json({ success: true, ...result });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Pemrosesan gagal" }, { status: 409 });
  }
}
