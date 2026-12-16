import { requireRole } from "@/src/lib/auth/authorization";
import { SummaryCard } from "@/src/components/dashboard/summary-card";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { BedDouble, CalendarCheck, CircleDollarSign, Users } from "lucide-react";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function DashboardPage() {
  const session = await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const [availableRooms, occupiedRooms, reservationCount, customerCount, reservations] = await Promise.all([
    prisma.room.count({ where: { status: "AVAILABLE" } }),
    prisma.room.count({ where: { status: "OCCUPIED" } }),
    prisma.reservation.count({ where: { checkIn: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } } }),
    prisma.customer.count(),
    prisma.reservation.findMany({
      include: { customer: true, room: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  const paidPayments = await prisma.payment.aggregate({
    where: { status: { in: ["SETTLEMENT", "CAPTURE"] } },
    _sum: { grossAmount: true },
  });
  const revenue = paidPayments._sum.grossAmount?.toNumber() ?? 0;

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Ringkasan operasional</p>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Selamat datang, {session.name}</h1>
        <p className="mt-2 text-sm text-taupe">Data ringkas untuk peran {session.role}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Kamar tersedia" value={String(availableRooms)} detail="Siap dijual" icon={BedDouble} tone="green" />
        <SummaryCard label="Reservasi" value={String(reservationCount)} detail="Hari ini atau mendatang" icon={CalendarCheck} tone="gold" />
        <SummaryCard label="Pembayaran berhasil" value={`Rp${revenue.toLocaleString("id-ID")}`} detail="Akumulasi transaksi" icon={CircleDollarSign} tone="green" />
        <SummaryCard label="Customer" value={String(customerCount)} detail={`${occupiedRooms} kamar terisi`} icon={Users} tone="taupe" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-espresso">Reservasi terbaru</p>
              <p className="mt-1 text-xs text-taupe">Pembaruan operasional hari ini</p>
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
                    <td className="py-4 text-taupe">{reservation.checkIn.toLocaleDateString("id-ID")}</td>
                    <td className="py-4">
                      <StatusBadge tone={reservation.status === "PENDING" ? "gold" : reservation.status === "CHECKED_IN" ? "green" : "taupe"}>{reservation.status}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
          <p className="text-sm font-semibold text-espresso">Status kamar</p>
          <div className="mt-5 space-y-4">
            {[["Tersedia", "18", "green"], ["Terisi", "29", "gold"], ["Cleaning", "4", "taupe"], ["Maintenance", "2", "red"]].map(([label, value, tone]) => (
              <div key={label} className="flex items-center justify-between rounded-lg bg-[#FAF7F0] px-4 py-3">
                <StatusBadge tone={tone as "green" | "gold" | "taupe" | "red"}>{label}</StatusBadge>
                <span className="text-lg font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
