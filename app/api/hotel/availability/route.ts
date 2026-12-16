import { NextRequest } from "next/server";
import { requireApiRole } from "@/src/lib/api/authorization";
import { checkAvailability } from "@/src/lib/hotel/reservation-service";

export async function GET(request: NextRequest) {
  const auth = await requireApiRole(["ADMIN", "MANAGER", "STAFF"]);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const roomTypeId = request.nextUrl.searchParams.get("roomTypeId");
  const checkIn = request.nextUrl.searchParams.get("checkIn");
  const checkOut = request.nextUrl.searchParams.get("checkOut");
  if (!roomTypeId || !checkIn || !checkOut) {
    return Response.json({ error: "roomTypeId, checkIn, dan checkOut wajib diisi" }, { status: 400 });
  }
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return Response.json({ error: "Rentang tanggal tidak valid" }, { status: 400 });
  }
  return Response.json(await checkAvailability(roomTypeId, start, end));
}
