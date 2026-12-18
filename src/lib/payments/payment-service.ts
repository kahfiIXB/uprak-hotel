import type { InternalPaymentStatus } from "./midtrans";
import type { ReservationStatus } from "@prisma/client";

const terminalFailureStatuses: InternalPaymentStatus[] = ["FAILED", "DENY", "EXPIRE", "CANCEL"];
const successfulStatuses: InternalPaymentStatus[] = ["SETTLEMENT", "CAPTURE"];

export function isPaymentTransitionAllowed(before: InternalPaymentStatus, next: InternalPaymentStatus) {
  if (before === next) return true;
  if (before === "REFUND") return false;
  if (next === "REFUND") return successfulStatuses.includes(before);
  if (before === "SETTLEMENT") return false;
  if (before === "CAPTURE") return next === "SETTLEMENT";
  if (terminalFailureStatuses.includes(before)) {
    return successfulStatuses.includes(next) || terminalFailureStatuses.includes(next);
  }
  return before === "PENDING";
}

export function reservationStatusFromPayment(status: InternalPaymentStatus): ReservationStatus | null {
  if (status === "SETTLEMENT" || status === "CAPTURE") return "CONFIRMED";
  if (status === "CANCEL" || status === "EXPIRE" || status === "REFUND") return "CANCELLED";
  return null;
}
