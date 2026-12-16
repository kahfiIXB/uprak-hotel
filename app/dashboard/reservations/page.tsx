import { requireRole } from "@/src/lib/auth/authorization";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function ReservationsPage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const reservations = await prisma.reservation.findMany({
    include: { customer: true, room: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Operasional</p><h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Reservasi</h1></div>
        <button className="h-10 rounded-md bg-forest px-4 text-sm font-semibold text-white">Reservasi baru</button>
      </div>
      <div className="rounded-xl border border-[#E3DACD] bg-white p-4 sm:p-5">
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <input aria-label="Cari reservasi" placeholder="Cari kode atau tamu" className="h-10 rounded-md border border-[#D8CEBF] px-3 text-sm" />
          <input aria-label="Tanggal check-in" type="date" className="h-10 rounded-md border border-[#D8CEBF] px-3 text-sm" />
          <select aria-label="Status reservasi" className="h-10 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm"><option>Semua status</option><option>Pending</option><option>Confirmed</option><option>Checked-in</option></select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase text-taupe"><tr className="border-b border-[#EEE8DE]"><th className="pb-3">Kode</th><th className="pb-3">Tamu</th><th className="pb-3">Kamar</th><th className="pb-3">Menginap</th><th className="pb-3">Status</th><th className="pb-3">Aksi</th></tr></thead>
            <tbody>{reservations.map((reservation) => (
              <tr key={reservation.id} className="border-b border-[#F1ECE4] last:border-0">
                <td className="py-4 font-semibold">{reservation.code}</td><td className="py-4">{reservation.customer.fullName}</td><td className="py-4 text-taupe">{reservation.room?.roomNumber ?? "-"}</td><td className="py-4 text-taupe">{reservation.checkIn.toLocaleDateString("id-ID")}–{reservation.checkOut.toLocaleDateString("id-ID")}</td>
                <td className="py-4"><StatusBadge tone={reservation.status === "PENDING" ? "gold" : reservation.status === "CHECKED_IN" ? "green" : "taupe"}>{reservation.status}</StatusBadge></td>
                <td className="py-4"><button className="font-semibold text-forest">Detail</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
