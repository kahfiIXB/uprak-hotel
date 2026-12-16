import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password maksimal 72 karakter")
  .regex(/[a-z]/, "Password harus memiliki huruf kecil")
  .regex(/[A-Z]/, "Password harus memiliki huruf besar")
  .regex(/[0-9]/, "Password harus memiliki angka");

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid").max(254),
  password: z.string().min(1, "Password wajib diisi").max(72),
});

export const customerRegistrationSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email: z.string().trim().email("Email tidak valid").max(254),
  phone: z
    .string()
    .trim()
    .regex(/^(?:\+62|62|0)8[0-9]{8,11}$/, "Nomor WhatsApp tidak valid"),
  password: passwordSchema,
});
