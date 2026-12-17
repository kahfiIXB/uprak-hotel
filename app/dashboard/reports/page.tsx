import { requireRole } from "@/src/lib/auth/authorization";
import { SummaryCard } from "@/src/components/dashboard/summary-card";
import { prisma } from "@/src/lib/prisma";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
import { BedDouble, CalendarDays, CircleDollarSign, Star } from "lucide-react";

export const instant = false;

function shiftMonth(monthKey: string, offset: number) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("id-ID", {
    month: "short",
    timeZone: "UTC",
  });
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function ReportsPage() {
  await requireRole(["ADMIN", "MANAGER"]);

  const currentMonth = getHotelLocalDateString().slice(0, 7);
  const firstMonth = shiftMonth(currentMonth, -5);
  const nextMonth = shiftMonth(currentMonth, 1);
  const rangeStart = new Date(`${firstMonth}-01T00:00:00.000+07:00`);
  const currentStart = new Date(`${currentMonth}-01T00:00:00.000+07:00`);
  const rangeEnd = new Date(`${nextMonth}-01T00:00:00.000+07:00`);
  const monthAfterCurrent = shiftMonth(currentMonth, 1);
  const currentEnd = new Date(`${monthAfterCurrent}-01T00:00:00.000+07:00`);
  const monthKeys = Array.from({ length: 6 }, (_, index) => shiftMonth(firstMonth, index));

  const [
    payments,
    roomCount,
    roomNights,
    reservationCount,
    reservationStatuses,
    reviews,
  ] = await Promise.all([
    prisma.payment.findMany({
      where: {
<<<<<<< HEAD
        provider: { not: "DEMO" },
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
        status: { in: ["SETTLEMENT", "CAPTURE"] },
        paidAt: { gte: rangeStart, lt: rangeEnd },
      },
      select: { grossAmount: true, paidAt: true },
    }),
    prisma.room.count({ where: { status: { notIn: ["MAINTENANCE", "OUT_OF_SERVICE"] } } }),
    prisma.reservation.findMany({
      where: {
        status: { in: ["CONFIRMED", "CHECKED_IN", "CHECKED_OUT"] },
        checkIn: { lt: currentEnd },
        checkOut: { gt: currentStart },
      },
      select: { checkIn: true, checkOut: true },
    }),
    prisma.reservation.count({
      where: {
        checkIn: { gte: currentStart, lt: currentEnd },
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
      },
    }),
    prisma.reservation.groupBy({
      by: ["status"],
      where: { checkIn: { gte: currentStart, lt: currentEnd } },
      _count: { _all: true },
    }),
    prisma.review.aggregate({
      where: { published: true },
      _avg: { rating: true },
      _count: { _all: true },
    }),
  ]);

  const revenueByMonth = new Map(monthKeys.map((key) => [key, 0]));
  for (const payment of payments) {
    if (!payment.paidAt) continue;
    const key = getHotelLocalDateString(payment.paidAt).slice(0, 7);
    revenueByMonth.set(key, (revenueByMonth.get(key) ?? 0) + payment.grossAmount.toNumber());
  }
  const currentRevenue = revenueByMonth.get(currentMonth) ?? 0;
  const peakRevenue = Math.max(...revenueByMonth.values(), 0);
  const daysInMonth = (currentEnd.getTime() - currentStart.getTime()) / 86400000;
  const occupiedNights = roomNights.reduce((total, reservation) => {
    const overlapStart = Math.max(reservation.checkIn.getTime(), currentStart.getTime());
    const overlapEnd = Math.min(reservation.checkOut.getTime(), currentEnd.getTime());
    return total + Math.max(0, Math.ceil((overlapEnd - overlapStart) / 86400000));
  }, 0);
  const occupancy = roomCount > 0 && daysInMonth > 0
    ? Math.round((occupiedNights / (roomCount * daysInMonth)) * 100)
    : null;
  const statusLabels: Record<string, string> = {
    PENDING: "Menunggu",
    CONFIRMED: "Dikonfirmasi",
    CHECKED_IN: "Check-in",
    CHECKED_OUT: "Check-out",
    CANCELLED: "Dibatalkan",
    NO_SHOW: "Tidak hadir",
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#80603D]">Analitik operasional</p>
          <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Laporan hotel</h1>
          <p className="mt-2 text-sm text-taupe">Ringkasan berdasarkan transaksi dan reservasi yang tercatat.</p>
        </div>
        <a
          href="/api/hotel/reports/export"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-[#D8CEBF] bg-white px-4 text-sm font-semibold text-forest hover:bg-[#FAF7F0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          Ekspor transaksi bulan ini (CSV)
        </a>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
<<<<<<< HEAD
        <SummaryCard label="Pendapatan bulan ini" value={formatMoney(currentRevenue)} detail="Settlement dan capture non-demo terverifikasi" icon={CircleDollarSign} tone="green" />
=======
        <SummaryCard label="Pendapatan bulan ini" value={formatMoney(currentRevenue)} detail="Settlement dan capture terverifikasi" icon={CircleDollarSign} tone="green" />
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
        <SummaryCard label="Okupansi bulan ini" value={occupancy === null ? "—" : `${occupancy}%`} detail={occupancy === null ? "Belum ada kamar operasional" : `${occupiedNights} malam kamar terpesan`} icon={BedDouble} tone="gold" />
        <SummaryCard label="Reservasi bulan ini" value={String(reservationCount)} detail="Berdasarkan tanggal check-in" icon={CalendarDays} tone="taupe" />
        <SummaryCard label="Rating ulasan" value={reviews._avg.rating === null ? "—" : reviews._avg.rating.toFixed(1)} detail={reviews._count._all === 0 ? "Belum ada ulasan terbit" : `${reviews._count._all} ulasan terbit`} icon={Star} tone="gold" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <article className="rounded-2xl border border-[#E3DACD] bg-white p-5 sm:p-6">
          <div>
            <h2 className="font-semibold text-espresso">Pendapatan enam bulan terakhir</h2>
<<<<<<< HEAD
            <p className="mt-1 text-sm text-taupe">Settlement dan capture non-demo; nilai simulasi dikecualikan.</p>
=======
            <p className="mt-1 text-sm text-taupe">Hanya pembayaran yang sudah settlement atau capture.</p>
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
          </div>
          {peakRevenue > 0 ? (
            <div className="mt-7 grid h-56 grid-cols-6 items-end gap-3 border-b border-l border-[#E3DACD] px-3">
              {monthKeys.map((key) => {
                const amount = revenueByMonth.get(key) ?? 0;
                const height = amount > 0 ? Math.max(4, (amount / peakRevenue) * 100) : 0;
                return (
                  <div key={key} className="flex h-full flex-col items-center justify-end gap-2">
                    <span className="text-center text-[10px] text-taupe sm:text-xs">{amount > 0 ? formatMoney(amount) : "—"}</span>
                    <div
                      role="img"
                      aria-label={`${monthLabel(key)}: ${formatMoney(amount)}`}
                      className="w-full rounded-t-md bg-[#B58B58]"
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-xs text-taupe">{monthLabel(key)}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-6 rounded-xl bg-[#FAF7F0] p-5 text-sm text-taupe">Belum ada pembayaran terverifikasi dalam enam bulan terakhir.</p>
          )}
        </article>

        <article className="rounded-2xl border border-[#E3DACD] bg-white p-5 sm:p-6">
          <h2 className="font-semibold text-espresso">Status reservasi bulan ini</h2>
          {reservationStatuses.length > 0 ? (
            <ul className="mt-5 space-y-3">
              {reservationStatuses.map(({ status, _count }) => (
                <li key={status} className="flex items-center justify-between gap-4 rounded-lg bg-[#FAF7F0] px-4 py-3">
                  <span className="text-sm text-taupe">{statusLabels[status] ?? status}</span>
                  <span className="font-semibold text-espresso">{_count._all}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 rounded-xl bg-[#FAF7F0] p-5 text-sm text-taupe">Belum ada reservasi dengan check-in bulan ini.</p>
          )}
        </article>
      </div>
    </section>
  );
}
