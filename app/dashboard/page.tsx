import { requireRole } from "@/src/lib/auth/authorization";
import { SummaryCard } from "@/src/components/dashboard/summary-card";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { BedDouble, CalendarCheck, CircleDollarSign, Users } from "lucide-react";
import { prisma } from "@/src/lib/prisma";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";

export const instant = false;

export default async function DashboardPage() {
  const session = await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const today = getHotelLocalDateString();
  const startOfToday = new Date(`${today}T00:00:00.000+07:00`);
  const [year, month] = today.slice(0, 7).split("-").map(Number);
  const nextMonthKey = month === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const monthStart = new Date(`${today.slice(0, 7)}-01T00:00:00.000+07:00`);
  const nextMonthStart = new Date(`${nextMonthKey}T00:00:00.000+07:00`);
  const [
    roomStatuses,
    reservationCount,
    customerCount,
    reservations,
    paidPayments,
    activities,
  ] = await Promise.all([
    prisma.room.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.reservation.count({
      where: {
        checkIn: { gte: startOfToday },
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
      },
    }),
    prisma.customer.count(),
    prisma.reservation.findMany({
      include: { customer: true, room: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.payment.aggregate({
      where: {
<<<<<<< HEAD
        provider: { not: "DEMO" },
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
        status: { in: ["SETTLEMENT", "CAPTURE"] },
        paidAt: { gte: monthStart, lt: nextMonthStart },
      },
      _sum: { grossAmount: true },
    }),
    prisma.auditLog.findMany({
      include: { actor: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  const roomCountByStatus = Object.fromEntries(
    roomStatuses.map(({ status, _count }) => [status, _count._all]),
  ) as Record<string, number>;
  const revenue = paidPayments._sum.grossAmount?.toNumber() ?? 0;
  const formatMoney = (amount: number) => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
  const formatDate = (date: Date) => date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });
  const roomStatusItems = [
    { status: "AVAILABLE", label: "Tersedia", tone: "green" as const },
    { status: "OCCUPIED", label: "Terisi", tone: "gold" as const },
    { status: "CLEANING", label: "Housekeeping", tone: "taupe" as const },
    { status: "MAINTENANCE", label: "Maintenance", tone: "red" as const },
    { status: "OUT_OF_SERVICE", label: "Tidak beroperasi", tone: "red" as const },
  ];

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Ringkasan operasional</p>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Selamat datang, {session.name}</h1>
        <p className="mt-2 text-sm text-taupe">Data ringkas untuk peran {session.role}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Kamar tersedia" value={String(roomCountByStatus.AVAILABLE ?? 0)} detail="Status operasional" icon={BedDouble} tone="green" />
        <SummaryCard label="Reservasi" value={String(reservationCount)} detail="Check-in hari ini dan mendatang" icon={CalendarCheck} tone="gold" />
        <SummaryCard label="Pendapatan bulan ini" value={formatMoney(revenue)} detail="Pembayaran terverifikasi" icon={CircleDollarSign} tone="green" />
        <SummaryCard label="Customer" value={String(customerCount)} detail="Total profil terdaftar" icon={Users} tone="taupe" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-espresso">Reservasi terbaru</p>
              <p className="mt-1 text-xs text-taupe">Pemesanan yang terakhir dibuat</p>
            </div>
            <a href="/dashboard/reservations" className="text-sm font-semibold text-forest">Lihat semua</a>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-taupe">
                <tr className="border-b border-[#EEE8DE]">
                  <th className="pb-3">Tamu</th><th className="pb-3">Kamar</th><th className="pb-3">Tanggal</th><th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((reservation) => (
                  <tr key={reservation.id} className="border-b border-[#F1ECE4] last:border-0">
                    <td className="py-4 font-semibold">{reservation.customer.fullName}</td>
                    <td className="py-4 text-taupe">{reservation.room?.roomNumber ?? "-"}</td>
                    <td className="py-4 text-taupe">{formatDate(reservation.checkIn)}</td>
                    <td className="py-4">
                      <StatusBadge tone={reservation.status === "PENDING" ? "gold" : reservation.status === "CHECKED_IN" ? "green" : "taupe"}>{reservation.status}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {reservations.length === 0 && (
              <p className="py-8 text-center text-sm text-taupe">Belum ada reservasi untuk ditampilkan.</p>
            )}
          </div>
        </article>
        <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
          <p className="text-sm font-semibold text-espresso">Status kamar</p>
          <div className="mt-5 space-y-4">
            {roomStatusItems.map(({ status, label, tone }) => (
              <div key={status} className="flex items-center justify-between rounded-lg bg-[#FAF7F0] px-4 py-3">
                <StatusBadge tone={tone}>{label}</StatusBadge>
                <span className="text-lg font-semibold">{roomCountByStatus[status] ?? 0}</span>
              </div>
            ))}
          </div>
        </article>
      </div>
      <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-espresso">Aktivitas terbaru</h2>
            <p className="mt-1 text-xs text-taupe">Perubahan yang tercatat di audit log</p>
          </div>
          <a href="/dashboard/audit-logs" className="text-sm font-semibold text-forest">Buka audit log</a>
        </div>
        {activities.length > 0 ? (
          <ul className="mt-4 divide-y divide-[#F1ECE4]">
            {activities.map((activity) => (
              <li key={activity.id} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium text-espresso">
                  {activity.actor?.name ?? "Sistem"} · {activity.action.replaceAll("_", " ")}
                </span>
                <time dateTime={activity.createdAt.toISOString()} className="text-xs text-taupe">
                  {activity.createdAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-lg bg-[#FAF7F0] p-4 text-sm text-taupe">Belum ada aktivitas tercatat.</p>
        )}
      </article>
    </section>
  );
}
