import { z } from "zod";

export const roomTypeCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).nullable().optional(),
  basePrice: z.coerce.number().finite().positive().max(9999999999.99),
  capacity: z.coerce.number().int().min(1).max(20),
  sizeSqm: z.coerce.number().int().positive().nullable().optional(),
  imageUrl: z.union([z.string().trim().url(), z.literal("")]).nullable().optional()
    .transform((value) => value === "" ? null : value),
  facilityIds: z.array(z.string().min(1)).max(100).refine(
    (facilityIds) => new Set(facilityIds).size === facilityIds.length,
    "Fasilitas tidak boleh dipilih lebih dari sekali",
  ).optional(),
});

export const roomCreateSchema = z.object({
  roomNumber: z.string().trim().min(1).max(20),
  floor: z.coerce.number().int().nullable().optional(),
  roomTypeId: z.string().min(1),
  status: z.enum(["AVAILABLE", "OCCUPIED", "CLEANING", "MAINTENANCE", "OUT_OF_SERVICE"]).optional(),
});

export const facilitySchema = z.object({
  name: z.string().trim().min(2).max(100),
  icon: z.string().trim().max(50).optional(),
});

export const customerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^(?:\+62|62|0)8[0-9]{8,11}$/),
  email: z.string().trim().email().max(254).optional(),
  identityType: z.string().trim().max(50).optional(),
  identityNo: z.string().trim().max(100).optional(),
  address: z.string().trim().max(1000).optional(),
});

const extraServiceSelectionSchema = z.object({
  id: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(10),
});

const extraServiceSelectionsSchema = z.array(extraServiceSelectionSchema).max(10).refine(
  (items) => new Set(items.map((item) => item.id)).size === items.length,
  "Layanan tambahan tidak boleh dipilih lebih dari sekali",
);

export const reservationCreateSchema = z.object({
  customerId: z.string().min(1),
  roomId: z.string().min(1).optional(),
  roomTypeId: z.string().min(1).optional(),
  checkIn: z.string().datetime(),
  checkOut: z.string().datetime(),
  adults: z.coerce.number().int().min(1).max(20),
  children: z.coerce.number().int().min(0).max(20).optional(),
  specialRequest: z.string().trim().max(1000).optional(),
  extraServices: extraServiceSelectionsSchema.optional(),
});

const customerBookingFieldsSchema = reservationCreateSchema
  .omit({ customerId: true, roomTypeId: true })
  .extend({ roomId: z.string().min(1) });

const guestContactFields = {
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  phone: z.string().trim().regex(/^(?:\+62|62|0)8[0-9]{8,11}$/).transform(
    (value) => value.replace(/^(\+62|62)/, "0"),
  ),
};

function isValidBookingDates(reservation: { checkIn: string; checkOut: string }) {
  return new Date(reservation.checkOut) > new Date(reservation.checkIn);
}

function hasValidGuestCount(reservation: { adults: number; children?: number }) {
  return reservation.adults + (reservation.children ?? 0) <= 20;
}

function withBookingConstraints<
  T extends { checkIn: string; checkOut: string; adults: number; children?: number },
>(schema: z.ZodType<T>) {
  return schema
    .refine((reservation) => isValidBookingDates(reservation), {
      message: "Tanggal check-out harus setelah check-in",
      path: ["checkOut"],
    })
    .refine((reservation) => hasValidGuestCount(reservation), {
      message: "Jumlah tamu maksimal 20 orang",
      path: ["children"],
    });
}

export const customerBookingSchema = withBookingConstraints(customerBookingFieldsSchema);
export const guestBookingSchema = withBookingConstraints(
  customerBookingFieldsSchema.extend(guestContactFields),
);

export const reservationStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "NO_SHOW"]),
});

export const paymentCreateSchema = z.object({
  reservationId: z.string().min(1),
  provider: z.enum(["CASH", "CARD", "TRANSFER"]),
  paymentType: z.string().trim().max(100).optional(),
}).strict();

export const customerPaymentCreateSchema = z.object({
  reservationId: z.string().min(1),
  provider: z.enum(["CASH", "CARD", "TRANSFER"]),
  paymentType: z.string().trim().max(100).optional(),
}).strict();

<<<<<<< HEAD
export const demoPaymentCreateSchema = z.object({
  reservationId: z.string().min(1),
  paymentType: z.enum([
    "VIRTUAL_ACCOUNT_BCA",
    "VIRTUAL_ACCOUNT_BNI",
    "VIRTUAL_ACCOUNT_BRI",
    "QRIS_DEMO",
    "EWALLET_DEMO",
    "BANK_TRANSFER_DEMO",
  ]),
});

export type DemoPaymentType = z.infer<typeof demoPaymentCreateSchema>["paymentType"];

export const demoPaymentOutcomeSchema = z.object({
  outcome: z.enum(["SETTLEMENT", "DENY", "EXPIRE"]),
});

export type DemoPaymentOutcome = z.infer<typeof demoPaymentOutcomeSchema>["outcome"];

=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
export const paymentStatusSchema = z.object({
  status: z.enum(["PENDING", "SETTLEMENT", "CAPTURE", "DENY", "CANCEL", "REFUND", "FAILED"]),
});

export const housekeepingSchema = z.object({
  roomId: z.string().min(1),
  status: z.enum(["PENDING", "IN_PROGRESS", "CLEAN", "INSPECTED"]),
  notes: z.string().trim().max(1000).optional(),
  assignedTo: z.string().trim().max(100).optional(),
});

export const extraServiceSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).nullable().optional(),
  price: z.coerce.number().finite().positive().max(9999999999.99),
  active: z.boolean().optional(),
});

const voucherFieldsSchema = z.object({
  code: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9_-]+$/).transform((value) => value.toUpperCase()),
  description: z.string().trim().max(500).nullable().optional(),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z.coerce.number().finite().positive().max(9999999999.99),
  maxDiscount: z.coerce.number().finite().positive().nullable().optional(),
  minSpend: z.coerce.number().finite().min(0).max(9999999999.99),
  usageLimit: z.coerce.number().int().positive().nullable().optional(),
  startsAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
  active: z.boolean(),
});

export const voucherCreateSchema = voucherFieldsSchema.refine(
  (voucher) => new Date(voucher.expiresAt) > new Date(voucher.startsAt),
  { message: "Tanggal kedaluwarsa harus setelah tanggal mulai", path: ["expiresAt"] },
).refine(
  (voucher) => voucher.discountType !== "PERCENTAGE" || voucher.discountValue <= 100,
  { message: "Diskon persentase maksimal 100%", path: ["discountValue"] },
);

export const voucherUpdateSchema = voucherFieldsSchema.partial();

export const complaintCreateSchema = z.object({
  subject: z.string().trim().min(4).max(120),
  message: z.string().trim().min(10).max(5000),
  reservationId: z.string().min(1).nullable().optional(),
});

export const complaintUpdateSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]),
  resolution: z.string().trim().max(5000).nullable().optional(),
});

export const reviewCreateSchema = z.object({
  reservationId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).nullable().optional(),
});

export const reviewPublishSchema = z.object({
  published: z.boolean(),
});
