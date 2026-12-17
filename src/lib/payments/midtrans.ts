import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const transactionStatuses = [
  "pending",
  "authorize",
  "capture",
  "settlement",
  "deny",
  "cancel",
  "expire",
  "refund",
  "partial_refund",
  "failure",
] as const;

const fraudStatuses = ["accept", "deny", "challenge"] as const;

export const midtransNotificationSchema = z.object({
  order_id: z.string().min(1).max(50),
  status_code: z.string().regex(/^\d{3}$/),
  gross_amount: z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/),
  signature_key: z.string().regex(/^[a-f0-9]{128}$/i),
  transaction_id: z.string().max(100).optional(),
  transaction_status: z.enum(transactionStatuses),
  fraud_status: z.enum(fraudStatuses).optional(),
  payment_type: z.string().max(50).optional(),
});

export const midtransStatusResponseSchema = midtransNotificationSchema
  .omit({ signature_key: true })
  .extend({ signature_key: z.string().optional() });

const snapResponseSchema = z.object({
  token: z.string().min(1),
  redirect_url: z.string().url(),
});

export type MidtransNotification = z.infer<typeof midtransNotificationSchema>;
export type MidtransStatusResponse = z.infer<typeof midtransStatusResponseSchema>;
export type MidtransPaymentUpdate = Omit<MidtransNotification, "signature_key"> & {
  signature_key?: string;
};

export type InternalPaymentStatus =
  | "PENDING"
  | "SETTLEMENT"
  | "CAPTURE"
  | "DENY"
  | "EXPIRE"
  | "CANCEL"
  | "REFUND"
  | "FAILED";

const MIDTRANS_API_BASE_URL = "https://api.sandbox.midtrans.com";
const MIDTRANS_SNAP_BASE_URL = "https://app.sandbox.midtrans.com";

<<<<<<< HEAD
export class MidtransSnapRequestError extends Error {
  constructor(readonly statusCode: number) {
    super(`Midtrans Sandbox menolak pembuatan pembayaran (HTTP ${statusCode}).`);
    this.name = "MidtransSnapRequestError";
  }
}

export function getMidtransSnapFailureMessage(error: unknown) {
  if (error instanceof MidtransSnapRequestError && error.statusCode === 403) {
    return "Midtrans Sandbox menolak pembuatan Snap (HTTP 403). Pastikan fitur Snap aktif untuk akun Sandbox dan Server Key berasal dari merchant yang sama.";
  }
  if (error instanceof MidtransSnapRequestError && error.statusCode === 401) {
    return "Midtrans Sandbox menolak autentikasi (HTTP 401). Pastikan Server Key Sandbox aktif dan berasal dari merchant yang sama.";
  }
  return "Pembayaran belum dapat dimulai. Silakan coba kembali atau hubungi staf hotel.";
}

export function getMidtransSandboxServerKey() {
  if (process.env.MIDTRANS_IS_PRODUCTION === "true") {
    throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  }
  if (process.env.MIDTRANS_MOCK_MODE === "true") {
    throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!serverKey) throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  if (!serverKey.startsWith("SB-Mid-server-")) {
    throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  }
  return serverKey;
}

=======
export function getMidtransSandboxServerKey() {
  if (process.env.MIDTRANS_IS_PRODUCTION === "true") {
    throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  }
  if (process.env.MIDTRANS_MOCK_MODE === "true") {
    throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!serverKey) throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  if (!serverKey.startsWith("SB-Mid-server-")) {
    throw new Error("Pembayaran Sandbox belum siap dikonfigurasi.");
  }
  return serverKey;
}

>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
export function verifyMidtransSignature(notification: MidtransNotification) {
  let serverKey: string;
  try {
    serverKey = getMidtransSandboxServerKey();
  } catch {
    return false;
  }

  const expected = createHash("sha512")
    .update(`${notification.order_id}${notification.status_code}${notification.gross_amount}${serverKey}`)
    .digest();
  const received = Buffer.from(notification.signature_key, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function mapMidtransStatus(notification: MidtransPaymentUpdate): InternalPaymentStatus {
  switch (notification.transaction_status) {
    case "capture":
      if (notification.fraud_status === "deny") return "DENY";
      if (notification.fraud_status === "challenge") return "PENDING";
      return "CAPTURE";
    case "settlement":
      return "SETTLEMENT";
    case "deny":
      return "DENY";
    case "cancel":
      return "CANCEL";
    case "expire":
      return "EXPIRE";
    case "refund":
    case "partial_refund":
      return "REFUND";
    case "pending":
    case "authorize":
      return "PENDING";
    case "failure":
      return "FAILED";
    default: {
      const unexpected: never = notification.transaction_status;
      throw new Error(`Status transaksi Midtrans tidak didukung: ${unexpected}`);
    }
  }
}

export function midtransNotificationKey(notification: MidtransPaymentUpdate) {
  return createHash("sha256")
    .update([
      notification.order_id,
      notification.transaction_status,
      notification.status_code,
      notification.gross_amount,
      notification.fraud_status ?? "",
    ].join("\0"))
    .digest("hex");
}

export function midtransSnapRedirectUrl(snapToken: string) {
  return `${MIDTRANS_SNAP_BASE_URL}/snap/v2/vtweb/${encodeURIComponent(snapToken)}`;
}

export async function createMidtransSnap(params: {
  orderId: string;
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  finishUrl?: string;
}) {
  const serverKey = getMidtransSandboxServerKey();
<<<<<<< HEAD
  const response = await fetch(`${MIDTRANS_SNAP_BASE_URL}/snap/v1/transactions`, {
=======
  const response = await fetch(`${MIDTRANS_API_BASE_URL}/snap/v1/transactions`, {
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: params.orderId,
        gross_amount: params.grossAmount,
      },
      customer_details: {
        first_name: params.customerName,
        email: params.customerEmail,
        ...(params.customerPhone ? { phone: params.customerPhone } : {}),
      },
      ...(params.finishUrl ? { callbacks: { finish: params.finishUrl } } : {}),
    }),
  });

  if (!response.ok) {
<<<<<<< HEAD
    throw new MidtransSnapRequestError(response.status);
=======
    throw new Error(`Midtrans Sandbox menolak pembuatan pembayaran (HTTP ${response.status}).`);
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
  }
  const parsed = snapResponseSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new Error("Respons pembuatan pembayaran Midtrans tidak valid.");

  const redirectUrl = new URL(parsed.data.redirect_url);
  if (redirectUrl.protocol !== "https:" || redirectUrl.hostname !== "app.sandbox.midtrans.com") {
    throw new Error("URL pembayaran Midtrans Sandbox tidak valid.");
  }
  return { snapToken: parsed.data.token, redirectUrl: redirectUrl.toString() };
}

export async function fetchMidtransStatus(orderId: string) {
  const serverKey = getMidtransSandboxServerKey();
  const response = await fetch(
    `${MIDTRANS_API_BASE_URL}/v2/${encodeURIComponent(orderId)}/status`,
    {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
      },
    },
  );
  if (!response.ok) throw new Error(`Status Midtrans Sandbox tidak tersedia (HTTP ${response.status}).`);
  const parsed = midtransStatusResponseSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new Error("Respons status Midtrans tidak valid.");
  return parsed.data;
}
