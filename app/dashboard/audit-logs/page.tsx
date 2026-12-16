import { requireRole } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import { ScrollText } from "lucide-react";

export const instant = false;

export default async function AuditLogsPage() {
  await requireRole(["ADMIN"]);
  const logs = await prisma.auditLog.findMany({
    include: {
      actor: { select: { name: true, email: true } },
      reservation: { select: { code: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <section className="space-y-5">
      <header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Keamanan dan akuntabilitas</p><h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Audit log</h1><p className="mt-2 text-sm text-taupe">Riwayat perubahan operasional terbaru. Hanya ADMIN yang dapat melihat halaman ini.</p></header>
      {logs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-10 text-center"><ScrollText className="mx-auto text-forest" size={30} /><h2 className="mt-4 font-semibold text-espresso">Belum ada aktivitas tercatat</h2><p className="mt-2 text-sm text-taupe">Aksi penting yang tercatat akan muncul di sini.</p></div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-taupe"><tr className="border-b border-[#EEE8DE]"><th scope="col" className="pb-3 pr-4">Waktu</th><th scope="col" className="pb-3 pr-4">Aktor</th><th scope="col" className="pb-3 pr-4">Aksi</th><th scope="col" className="pb-3 pr-4">Entitas</th><th scope="col" className="pb-3">Reservasi</th></tr></thead>
            <tbody>{logs.map((log) => (
              <tr key={log.id} className="border-b border-[#F1ECE4] last:border-0">
                <td className="py-4 pr-4 text-xs text-taupe">{log.createdAt.toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</td>
                <td className="py-4 pr-4">{log.actor?.name ?? "Sistem"}<span className="mt-1 block text-xs text-taupe">{log.actor?.email ?? "—"}</span></td>
                <td className="py-4 pr-4 font-semibold text-espresso">{log.action.replaceAll("_", " ")}</td>
                <td className="py-4 pr-4 text-taupe">{log.entityType}</td>
                <td className="py-4 text-taupe">{log.reservation?.code ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="mt-4 text-xs text-taupe">Menampilkan maksimal 200 aktivitas terbaru; detail before/after tidak ditampilkan pada tabel ini.</p>
        </div>
      )}
    </section>
  );
}
