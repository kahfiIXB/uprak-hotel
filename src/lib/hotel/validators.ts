import { z } from "zod";

export const roomTypeCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional(),
  basePrice: z.coerce.number().positive(),
  capacity: z.coerce.number().int().min(1).max(20),
  sizeSqm: z.coerce.number().int().positive().optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal("")),
  facilityIds: z.array(z.string().min(1)).optional(),
});

export const roomCreateSchema = z.object({
  roomNumber: z.string().trim().min(1).max(20),
  floor: z.coerce.number().int().optional(),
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

export const reservationCreateSchema = z.object({
  customerId: z.string().min(1),
  roomId: z.string().min(1).optional(),
  roomTypeId: z.string().min(1).optional(),
  checkIn: z.string().datetime(),
  checkOut: z.string().datetime(),
  adults: z.coerce.number().int().min(1).max(20),
  children: z.coerce.number().int().min(0).max(20).optional(),
  specialRequest: z.string().trim().max(1000).optional(),
});

export const reservationStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED", "NO_SHOW"]),
});

export const paymentCreateSchema = z.object({
  reservationId: z.string().min(1),
  provider: z.enum(["MIDTRANS", "CASH", "CARD", "TRANSFER"]),
  grossAmount: z.coerce.number().positive(),
  paymentType: z.string().trim().max(100).optional(),
});

export const paymentStatusSchema = z.object({
  status: z.enum(["PENDING", "SETTLEMENT", "CAPTURE", "DENY", "EXPIRE", "CANCEL", "REFUND", "FAILED"]),
});

export const housekeepingSchema = z.object({
  roomId: z.string().min(1),
  status: z.enum(["PENDING", "IN_PROGRESS", "CLEAN", "INSPECTED"]),
  notes: z.string().trim().max(1000).optional(),
  assignedTo: z.string().trim().max(100).optional(),
});
