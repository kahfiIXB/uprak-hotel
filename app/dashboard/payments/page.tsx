import { requireRole } from "@/src/lib/auth/authorization";
import { StatusBadge } from "@/src/components/ui/status-badge";
import { SummaryCard } from "@/src/components/dashboard/summary-card";
import { prisma } from "@/src/lib/prisma";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
import { CircleDollarSign, Clock3, RotateCcw } from "lucide-react";

export const instant = false;

function paymentTone(status: string): "green" | "gold" | "taupe" | "red" {
  if (status === "SETTLEMENT" || status === "CAPTURE") return "green";
  if (status === "PENDING") return "gold";
  if (status === "DENY" || status === "FAILED") return "red";
  return "taupe";
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function PaymentsPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const today = getHotelLocalDateString();
  const startOfDay = new Date(`${today}T00:00:00.000+07:00`);
  const startOfTomorrow = new Date(startOfDay.getTime() + 86400000);
  const [paymentsToday, pendingPayments, refundedPayments, payments] = await Promise.all([
    prisma.payment.aggregate({
      where: {
        status: { in: ["SETTLEMENT", "CAPTURE"] },
        paidAt: { gte: startOfDay, lt: startOfTomorrow },
      },
      _sum: { grossAmount: true },
    }),
    prisma.payment.aggregate({
      where: { status: "PENDING" },
      _sum: { grossAmount: true },
      _count: { _all: true },
    }),
    prisma.payment.aggregate({
      where: { status: "REFUND" },
      _sum: { grossAmount: true },
      _count: { _all: true },
    }),
    prisma.payment.findMany({
      include: { reservation: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);
  const summary = [
    { label: "Pembayaran terverifikasi hari ini", value: formatMoney(paymentsToday._sum.grossAmount?.toNumber() ?? 0), detail: "Settlement dan capture", icon: CircleDollarSign, tone: "green" as const },
    { label: "Menunggu pembayaran", value: formatMoney(pendingPayments._sum.grossAmount?.toNumber() ?? 0), detail: `${pendingPayments._count._all} transaksi`, icon: Clock3, tone: "gold" as const },
    { label: "Pengembalian dana", value: formatMoney(refundedPayments._sum.grossAmount?.toNumber() ?? 0), detail: `${refundedPayments._count._all} transaksi refund`, icon: RotateCcw, tone: "taupe" as const },
  ];

  return (
    <section className="space-y-5">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#80603D]">Transaksi</p>
        <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Pembayaran</h1>
        <p className="mt-2 text-sm text-taupe">Ringkasan ini mengikuti status transaksi yang tercatat di sistem.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summary.map((item) => <SummaryCard key={item.label} {...item} />)}
      </div>
      <div className="rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="font-semibold text-espresso">Transaksi terbaru</h2>
          <p className="mt-1 text-sm text-taupe">Maksimal 200 transaksi terbaru ditampilkan.</p>
        </div>
        {payments.length === 0 ? (
          <p className="rounded-xl bg-[#FAF7F0] p-6 text-center text-sm text-taupe">Belum ada transaksi pembayaran.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-taupe">
                <tr className="border-b border-[#EEE8DE]">
                  <th scope="col" className="pb-3 pr-4">Order ID</th>
                  <th scope="col" className="pb-3 pr-4">Reservasi</th>
                  <th scope="col" className="pb-3 pr-4">Nominal</th>
                  <th scope="col" className="pb-3 pr-4">Status</th>
                  <th scope="col" className="pb-3">Dibuat</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-[#F1ECE4] last:border-0">
                    <td className="break-all py-4 pr-4 font-mono text-xs font-semibold">{payment.orderId}</td>
                    <td className="py-4 pr-4 text-taupe">{payment.reservation.code}</td>
                    <td className="py-4 pr-4">{formatMoney(payment.grossAmount.toNumber())}</td>
                    <td className="py-4 pr-4"><StatusBadge tone={paymentTone(payment.status)}>{payment.status}</StatusBadge></td>
                    <td className="py-4 text-taupe">{payment.createdAt.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
