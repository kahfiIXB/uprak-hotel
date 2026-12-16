import { requireRole } from "@/src/lib/auth/authorization";
import { SummaryCard } from "@/src/components/dashboard/summary-card";
import { CalendarDays, CircleDollarSign, BedDouble, Star } from "lucide-react";

export const instant = false;

export default async function ReportsPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Analitik</p><h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Laporan</h1></div>
        <button className="h-10 rounded-md border border-[#D8CEBF] bg-white px-4 text-sm font-semibold">Ekspor laporan</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Pendapatan bulan ini" value="Rp186.4jt" detail="+12.2%" icon={CircleDollarSign} tone="green" />
        <SummaryCard label="Okupansi" value="78.4%" detail="+5.1%" icon={BedDouble} tone="gold" />
        <SummaryCard label="Reservasi" value="248" detail="+18 booking" icon={CalendarDays} tone="taupe" />
        <SummaryCard label="Rating tamu" value="4.8" detail="126 ulasan" icon={Star} tone="gold" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
          <p className="text-sm font-semibold">Pendapatan 6 bulan</p>
          <div className="mt-6 flex h-52 items-end gap-3 border-b border-l border-[#E3DACD] px-3">
            {[42,58,51,72,64,84].map((height, index) => <div key={index} className="flex-1 rounded-t-md bg-gold" style={{ height: `${height}%` }} />)}
          </div>
        </article>
        <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
          <p className="text-sm font-semibold">Sumber reservasi</p>
          <div className="mt-5 space-y-4">
            {[["Website", "64%"],["Walk-in","21%"],["OTA","15%"]].map(([label,value]) => (
              <div key={label}><div className="mb-2 flex justify-between text-sm"><span>{label}</span><span className="font-semibold">{value}</span></div><div className="h-2 rounded-full bg-[#EEE8DE]"><div className="h-2 rounded-full bg-forest" style={{width:value}} /></div></div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
