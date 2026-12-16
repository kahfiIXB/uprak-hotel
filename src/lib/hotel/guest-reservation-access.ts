import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";

const GUEST_ACCESS_AFTER_CHECKOUT_MS = 30 * 24 * 60 * 60 * 1000;

export function createGuestReservationAccess(checkOut: Date) {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashGuestReservationAccessToken(token),
    expiresAt: new Date(checkOut.getTime() + GUEST_ACCESS_AFTER_CHECKOUT_MS),
  };
}

export function guestReservationAccessMaxAge(expiresAt: Date) {
  return Math.max(1, Math.ceil((expiresAt.getTime() - Date.now()) / 1000));
}

export function hashGuestReservationAccessToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function guestReservationCookieName(reservationId: string) {
  const idHash = createHash("sha256").update(reservationId).digest("hex").slice(0, 20);
  return `velora_guest_${idHash}`;
}

export async function getGuestReservationAccessToken(reservationId: string) {
  const cookieStore = await cookies();
  return cookieStore.get(guestReservationCookieName(reservationId))?.value ?? null;
}

export async function hasGuestReservationAccess(reservationId: string) {
  const token = await getGuestReservationAccessToken(reservationId);
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;

  const access = await prisma.guestReservationAccess.findFirst({
    where: {
      reservationId,
      tokenHash: hashGuestReservationAccessToken(token),
      expiresAt: { gt: new Date() },
    },
    select: { reservationId: true },
  });
  return access !== null;
}
