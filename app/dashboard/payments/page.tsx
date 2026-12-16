import { requireRole } from "@/src/lib/auth/authorization";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function PaymentsPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const payments = await prisma.payment.findMany({
    include: { reservation: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <section className="space-y-5">
      <div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Midtrans</p><h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Pembayaran</h1></div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[["Hari ini", "Rp24.8jt"], ["Pending", "Rp4.1jt"], ["Refund", "Rp420rb"]].map(([label, value]) => (
          <article key={label} className="rounded-xl border border-[#E3DACD] bg-white p-5"><p className="text-sm text-taupe">{label}</p><p className="mt-2 text-xl font-semibold">{value}</p></article>
        ))}
      </div>
      <div className="rounded-xl border border-[#E3DACD] bg-white p-4 sm:p-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="text-xs uppercase text-taupe"><tr className="border-b border-[#EEE8DE]"><th className="pb-3">Payment ID</th><th className="pb-3">Reservasi</th><th className="pb-3">Nominal</th><th className="pb-3">Status</th></tr></thead>
            <tbody>{payments.map((payment) => (
              <tr key={payment.id} className="border-b border-[#F1ECE4] last:border-0"><td className="py-4 font-semibold">{payment.orderId}</td><td className="py-4 text-taupe">{payment.reservation.code}</td><td className="py-4">Rp{payment.grossAmount.toNumber().toLocaleString("id-ID")}</td><td className="py-4"><StatusBadge tone={payment.status === "PENDING" ? "gold" : "green"}>{payment.status}</StatusBadge></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
