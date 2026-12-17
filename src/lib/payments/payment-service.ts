import type { PaymentStatus, ReservationStatus } from "@prisma/client";

<<<<<<< HEAD
const terminalFailureStatuses: PaymentStatus[] = ["FAILED", "DENY", "EXPIRE", "CANCEL"];
const successfulStatuses: PaymentStatus[] = ["SETTLEMENT", "CAPTURE"];
=======
const terminalFailureStatuses: InternalPaymentStatus[] = ["FAILED", "DENY", "EXPIRE", "CANCEL"];
const successfulStatuses: InternalPaymentStatus[] = ["SETTLEMENT", "CAPTURE"];
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497

export function isPaymentTransitionAllowed(before: PaymentStatus, next: PaymentStatus) {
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

export function reservationStatusFromPayment(status: PaymentStatus): ReservationStatus | null {
  if (status === "SETTLEMENT" || status === "CAPTURE") return "CONFIRMED";
  if (status === "CANCEL" || status === "EXPIRE" || status === "REFUND") return "CANCELLED";
  return null;
}
