import { z } from "zod";
import { isSameOrigin } from "@/src/lib/auth/security";
import { hashRateLimitKey, verifyPhoneOtp } from "@/src/lib/otp/service";
import type { NextRequest } from "next/server";

const requestSchema = z.object({
  phone: z.string().trim().min(8).max(20),
  code: z.string().regex(/^\d{6}$/),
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
    return Response.json({ error: "Nomor atau kode OTP tidak valid" }, { status: 400 });
  }

  try {
    const result = await verifyPhoneOtp(
      parsed.data.phone,
      parsed.data.code,
      hashRateLimitKey(getClientAddress(request)),
    );
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Verifikasi OTP gagal";
    const status = message.includes("Batas") ? 429 : 400;
    return Response.json({ error: message }, { status });
  }
}
