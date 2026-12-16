import { z } from "zod";
import { isSameOrigin } from "@/src/lib/auth/security";
import { hashRateLimitKey, sendPhoneOtp } from "@/src/lib/otp/service";
import type { NextRequest } from "next/server";

const requestSchema = z.object({
  phone: z.string().trim().min(8).max(20),
});

function getClientAddress(request: NextRequest) {
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",").at(-1)?.trim() ?? "unknown";
  return "unknown";
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Permintaan tidak valid" }, { status: 403 });
  }
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Nomor WhatsApp tidak valid" }, { status: 400 });
  }

  try {
    const result = await sendPhoneOtp(
      parsed.data.phone,
      hashRateLimitKey(getClientAddress(request)),
    );
    return Response.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "OTP gagal dikirim";
    const status = message.includes("Batas") || message.includes("Tunggu") ? 429 : 400;
    return Response.json({ error: message }, { status });
  }
}
