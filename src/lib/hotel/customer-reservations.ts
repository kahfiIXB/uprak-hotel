export type CustomerReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW";

export type CustomerReservationRoom = {
  roomNumber: string;
  roomType: {
    name: string;
  };
};

export type CustomerPaymentStatus =
  | "PENDING"
  | "SETTLEMENT"
  | "CAPTURE"
  | "DENY"
  | "EXPIRE"
  | "CANCEL"
  | "REFUND"
  | "FAILED";

export type CustomerPaymentProvider = "MIDTRANS" | "CASH" | "CARD" | "TRANSFER";

export type CustomerPaymentSummary = {
  id: string;
  orderId: string;
<<<<<<< HEAD
  provider: CustomerPaymentProvider;
=======
<<<<<<< HEAD
  provider: "MIDTRANS" | "DEMO" | "CASH" | "CARD" | "TRANSFER";
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main
  status: CustomerPaymentStatus;
  grossAmount: number;
  paymentType: string | null;
  createdAt: string;
  expiresAt: string | null;
  paidAt: string | null;
};

export type CustomerReservationSummary = {
  id: string;
  code: string;
  status: CustomerReservationStatus;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  totalAmount: number;
  createdAt: string;
  room: CustomerReservationRoom | null;
};

export type CustomerReservationDetail = CustomerReservationSummary & {
  specialRequest: string | null;
  cancelledAt: string | null;
  payments: CustomerPaymentSummary[];
};

export const customerReservationStatuses: Record<
  CustomerReservationStatus,
  { label: string; tone: "green" | "gold" | "taupe" | "red" }
> = {
  PENDING: { label: "Menunggu konfirmasi", tone: "gold" },
  CONFIRMED: { label: "Dikonfirmasi", tone: "green" },
  CHECKED_IN: { label: "Sedang menginap", tone: "green" },
  CHECKED_OUT: { label: "Selesai", tone: "taupe" },
  CANCELLED: { label: "Dibatalkan", tone: "red" },
  NO_SHOW: { label: "Tidak datang", tone: "red" },
};
