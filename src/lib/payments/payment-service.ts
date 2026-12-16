import type { InternalPaymentStatus } from "./midtrans";
import type { ReservationStatus } from "@prisma/client";

const PAYMENT_RANK: Record<InternalPaymentStatus, number> = {
  PENDING: 1,
  FAILED: 2,
  DENY: 2,
  EXPIRE: 2,
  CANCEL: 2,
  SETTLEMENT: 4,
  CAPTURE: 4,
  REFUND: 5,
};

export function isPaymentTransitionAllowed(before: InternalPaymentStatus, next: InternalPaymentStatus) {
  if (before === next) return true;
  if (before === "REFUND") return false;
  if ((before === "SETTLEMENT" || before === "CAPTURE") &&
      (next === "PENDING" || next === "FAILED" || next === "DENY" || next === "EXPIRE" || next === "CANCEL")) {
    return false;
  }
  return PAYMENT_RANK[next] >= PAYMENT_RANK[before] || next === "DENY" || next === "EXPIRE" || next === "CANCEL";
}

export function reservationStatusFromPayment(status: InternalPaymentStatus): ReservationStatus | null {
  if (status === "SETTLEMENT" || status === "CAPTURE") return "CONFIRMED";
  if (status === "CANCEL" || status === "EXPIRE" || status === "REFUND") return "CANCELLED";
  return null;
}
