import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/src/lib/prisma";
import { sendOtp } from "./provider";

export const OTP_EXPIRY_SECONDS = 5 * 60;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;
const PHONE_SEND_LIMIT_PER_HOUR = 5;
const IP_SEND_LIMIT_PER_HOUR = 20;
const IP_VERIFY_LIMIT_PER_HOUR = 30;

function getHashSecret() {
  const secret = process.env.OTP_HASH_SECRET ?? process.env.AUTH_SECRET;
  if (!secret || (process.env.NODE_ENV === "production" && !process.env.OTP_HASH_SECRET)) {
    throw new Error("OTP_HASH_SECRET wajib dikonfigurasi");
  }
  return secret;
}

function hmac(value: string) {
  return createHmac("sha256", getHashSecret()).update(value).digest("hex");
}

export function normalizeWhatsAppPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("8") ? `62${digits}` : digits;
  if (!/^628[0-9]{8,11}$/.test(normalized)) {
    throw new Error("Nomor WhatsApp tidak valid");
  }
  return normalized;
}

export function hashOtpCode(phone: string, code: string) {
  return hmac(`${phone}:${code}`);
}

export function hashRateLimitKey(value: string) {
  return hmac(`rate:${value}`);
}

function safeCompare(a: string, b: string) {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function sendPhoneOtp(phoneInput: string, ipHash: string) {
  const phone = normalizeWhatsAppPhone(phoneInput);
  const now = new Date();
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const code = randomInt(100000, 1000000).toString();
  const record = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM OtpRequest WHERE phone = ${phone} ORDER BY createdAt DESC LIMIT 1 FOR UPDATE`;
    const [latest, phoneCount, ipCount] = await Promise.all([
      tx.otpRequest.findFirst({ where: { phone }, orderBy: { createdAt: "desc" } }),
      tx.otpRequest.count({ where: { phone, createdAt: { gte: hourAgo } } }),
      tx.otpRequest.count({ where: { ipHash, createdAt: { gte: hourAgo } } }),
    ]);

    if (latest && now.getTime() - latest.createdAt.getTime() < OTP_RESEND_COOLDOWN_SECONDS * 1000) {
      throw new Error("Tunggu sebelum meminta OTP baru");
    }
    if (phoneCount >= PHONE_SEND_LIMIT_PER_HOUR || ipCount >= IP_SEND_LIMIT_PER_HOUR) {
      throw new Error("Batas permintaan OTP tercapai. Coba kembali nanti");
    }

    return tx.otpRequest.create({
      data: {
        phone,
        ipHash,
        codeHash: hashOtpCode(phone, code),
        expiresAt: new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000),
      },
    });
  }, { isolationLevel: "Serializable", timeout: 10000 });

  const delivery = await sendOtp({ phone, code });
  return {
    requestId: record.id,
    expiresIn: OTP_EXPIRY_SECONDS,
    provider: delivery.provider,
    ...(delivery.provider === "mock" && process.env.NODE_ENV !== "production"
      ? { developmentCode: code }
      : {}),
  };
}

export async function verifyPhoneOtp(phoneInput: string, code: string, ipHash: string) {
  const phone = normalizeWhatsAppPhone(phoneInput);
  const now = new Date();
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const attemptCount = await prisma.otpRequest.aggregate({
    where: { ipHash, createdAt: { gte: hourAgo } },
    _sum: { attempts: true },
  });
  if ((attemptCount._sum.attempts ?? 0) >= IP_VERIFY_LIMIT_PER_HOUR) {
    throw new Error("Batas percobaan OTP tercapai. Coba kembali nanti");
  }

  const result = await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM OtpRequest
      WHERE phone = ${phone}
      ORDER BY createdAt DESC
      LIMIT 1
      FOR UPDATE
    `;
    const latest = rows[0]
      ? await tx.otpRequest.findUnique({ where: { id: rows[0].id } })
      : null;

    if (!latest || latest.expiresAt <= now || latest.consumedAt || latest.verifiedAt) {
      return { verified: false as const, error: "OTP tidak valid atau sudah kedaluwarsa" };
    }
    if (latest.attempts >= OTP_MAX_ATTEMPTS) {
      return { verified: false as const, error: "Batas percobaan OTP tercapai" };
    }

    const matches = safeCompare(latest.codeHash, hashOtpCode(phone, code));
    if (!matches) {
      await tx.otpRequest.update({
        where: { id: latest.id },
        data: { attempts: { increment: 1 } },
      });
      return { verified: false as const, error: "OTP tidak valid atau sudah kedaluwarsa" };
    }

    await tx.otpRequest.update({
      where: { id: latest.id },
      data: { verifiedAt: now },
    });
    return { verified: true as const, phone };
  }, { isolationLevel: "Serializable", timeout: 10000 });
  if (!result.verified) throw new Error(result.error);
  return result;
}
