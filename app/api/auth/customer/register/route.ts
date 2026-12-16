import { prisma } from "@/src/lib/prisma";
import { hashPassword } from "@/src/lib/auth/password";
import { customerRegistrationSchema } from "@/src/lib/auth/validation";
import { createSession, setSessionCookie } from "@/src/lib/auth/session";
import { isSameOrigin } from "@/src/lib/auth/security";
import { normalizeWhatsAppPhone } from "@/src/lib/otp/service";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }

  const parsed = customerRegistrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const phone = parsed.data.phone.replace(/^(\+62|62)/, "0");
  const otpPhone = normalizeWhatsAppPhone(phone);
  const passwordHash = await hashPassword(parsed.data.password);
  let user;
  try {
    user = await prisma.$transaction(async (tx) => {
      const otpRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM OtpRequest
        WHERE phone = ${otpPhone}
        ORDER BY createdAt DESC
        LIMIT 1
        FOR UPDATE
      `;
      const verifiedOtp = otpRows[0]
        ? await tx.otpRequest.findUnique({ where: { id: otpRows[0].id } })
        : null;
      if (
        !verifiedOtp ||
        !verifiedOtp.verifiedAt ||
        verifiedOtp.consumedAt ||
        verifiedOtp.expiresAt <= new Date()
      ) {
        throw new Error("Verifikasi nomor WhatsApp diperlukan sebelum registrasi");
      }

      const existing = await tx.user.findFirst({
        where: { OR: [{ email }, { phone }, { customer: { phone } }] },
      });
      if (existing) throw new Error("Email atau nomor WhatsApp sudah terdaftar");

      await tx.otpRequest.update({
        where: { id: verifiedOtp.id },
        data: { consumedAt: new Date() },
      });
      const createdUser = await tx.user.create({
        data: {
          name: parsed.data.name,
          email,
          phone,
          passwordHash,
          role: "CUSTOMER",
          status: "ACTIVE",
        },
      });
      await tx.customer.create({
        data: {
          userId: createdUser.id,
          fullName: parsed.data.name,
          phone,
        },
      });
      return createdUser;
    }, { isolationLevel: "Serializable", timeout: 10000 });
  } catch (error) {
    if (error instanceof Error && (
      error.message.includes("Verifikasi nomor") ||
      error.message.includes("sudah terdaftar")
    )) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "Email atau nomor WhatsApp sudah terdaftar" }, { status: 409 });
    }
    throw error;
  }

  const token = await createSession({ sub: user.id, role: "CUSTOMER", name: user.name });
  await setSessionCookie(token);

  return Response.json({ success: true, redirectTo: "/account" }, { status: 201 });
}
