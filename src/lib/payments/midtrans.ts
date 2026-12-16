import { createHash } from "node:crypto";

export type MidtransNotification = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_id?: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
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

export function verifyMidtransSignature(notification: MidtransNotification) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if ((!serverKey || process.env.MIDTRANS_MOCK_MODE === "true") &&
      notification.signature_key === "mock_signature") {
    return true;
  }
  if (!serverKey) return false;
  const digest = createHash("sha512")
    .update(
      `${notification.order_id}${notification.status_code}${notification.gross_amount}${serverKey}`,
    )
    .digest("hex");
  return digest === notification.signature_key;
}

export function mapMidtransStatus(notification: MidtransNotification): InternalPaymentStatus {
  switch (notification.transaction_status) {
    case "capture":
      return notification.fraud_status === "deny" ? "DENY" : "CAPTURE";
    case "settlement":
      return "SETTLEMENT";
    case "deny":
      return "DENY";
    case "cancel":
      return "CANCEL";
    case "expire":
      return "EXPIRE";
    case "refund":
      return "REFUND";
    case "pending":
      return "PENDING";
    default:
      return "FAILED";
  }
}

export function midtransNotificationKey(notification: MidtransNotification) {
  return [
    notification.order_id,
    notification.transaction_status,
    notification.status_code,
    notification.gross_amount,
    notification.fraud_status ?? "",
  ].join(":");
}

function midtransBaseUrl() {
  return process.env.MIDTRANS_IS_PRODUCTION === "true"
    ? "https://api.midtrans.com"
    : "https://api.sandbox.midtrans.com";
}

export function isMidtransMockMode() {
  return !process.env.MIDTRANS_SERVER_KEY || process.env.MIDTRANS_MOCK_MODE === "true";
}

export async function createMidtransSnap(params: {
  orderId: string;
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}) {
  if (isMidtransMockMode()) {
    return {
      mock: true,
      snapToken: `mock_snap_${params.orderId}`,
      redirectUrl: null,
    };
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const response = await fetch(`${midtransBaseUrl()}/snap/v1/transactions`, {
    method: "POST",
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
        phone: params.customerPhone,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Midtrans Snap gagal dibuat: ${response.status}`);
  }
  const result = (await response.json()) as { token: string; redirect_url: string };
  return { mock: false, snapToken: result.token, redirectUrl: result.redirect_url };
}

export async function fetchMidtransStatus(orderId: string) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi");
  const response = await fetch(`${midtransBaseUrl()}/v2/${encodeURIComponent(orderId)}/status`, {
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
    },
  });
  if (!response.ok) throw new Error(`Midtrans status tidak tersedia: ${response.status}`);
  return (await response.json()) as MidtransNotification;
}
