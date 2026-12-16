import { requireRole } from "@/src/lib/auth/authorization";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function RoomsPage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const rooms = await prisma.room.findMany({
    include: { roomType: true },
    orderBy: [{ floor: "asc" }, { roomNumber: "asc" }],
  });
  const toneFor = (status: string) =>
    status === "AVAILABLE" ? "green" : status === "OCCUPIED" ? "gold" : status === "MAINTENANCE" || status === "OUT_OF_SERVICE" ? "red" : "taupe";
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Inventori</p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Manajemen kamar</h1>
        </div>
        <button className="h-10 rounded-md bg-forest px-4 text-sm font-semibold text-white">Tambah kamar</button>
      </div>
      <div className="rounded-xl border border-[#E3DACD] bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input aria-label="Cari kamar" placeholder="Cari nomor atau tipe kamar" className="h-10 w-full rounded-md border border-[#D8CEBF] px-3 text-sm outline-none focus:border-gold sm:max-w-xs" />
          <select aria-label="Filter status" className="h-10 rounded-md border border-[#D8CEBF] bg-white px-3 text-sm">
            <option>Semua status</option><option>Tersedia</option><option>Terisi</option><option>Cleaning</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="text-xs uppercase text-taupe">
              <tr className="border-b border-[#EEE8DE]"><th className="pb-3">Nomor</th><th className="pb-3">Tipe</th><th className="pb-3">Lantai</th><th className="pb-3">Status</th><th className="pb-3">Aksi</th></tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room.id} className="border-b border-[#F1ECE4] last:border-0">
                  <td className="py-4 font-semibold">{room.roomNumber}</td><td className="py-4">{room.roomType.name}</td><td className="py-4 text-taupe">{room.floor ?? "-"}</td>
                  <td className="py-4"><StatusBadge tone={toneFor(room.status)}>{room.status}</StatusBadge></td>
                  <td className="py-4"><button className="text-sm font-semibold text-forest">Kelola</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
