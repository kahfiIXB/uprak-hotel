import { requireRole } from "@/src/lib/auth/authorization";
import { SummaryCard } from "@/src/components/dashboard/summary-card";
import { prisma } from "@/src/lib/prisma";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
<<<<<<< HEAD
import { CircleDollarSign, Clock3, RotateCcw, ShieldAlert } from "lucide-react";
=======
import { CircleDollarSign, Clock3, RotateCcw } from "lucide-react";
<<<<<<< HEAD
import { PaymentManagement } from "@/src/components/dashboard/payment-management";
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main

export const instant = false;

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
<<<<<<< HEAD
  const [paymentsToday, pendingPayments, refundedPayments, payments, reservations] = await Promise.all([
=======
<<<<<<< HEAD
  const [paymentsToday, pendingPayments, refundedPayments, demoPayments, payments] = await Promise.all([
    prisma.payment.aggregate({
      where: {
        provider: { not: "DEMO" },
=======
  const [paymentsToday, pendingPayments, refundedPayments, payments] = await Promise.all([
>>>>>>> origin/main
    prisma.payment.aggregate({
      where: {
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
        status: { in: ["SETTLEMENT", "CAPTURE"] },
        paidAt: { gte: startOfDay, lt: startOfTomorrow },
      },
      _sum: { grossAmount: true },
    }),
    prisma.payment.aggregate({
<<<<<<< HEAD
      where: { provider: { not: "DEMO" }, status: "PENDING" },
=======
      where: { status: "PENDING" },
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      _sum: { grossAmount: true },
      _count: { _all: true },
    }),
    prisma.payment.aggregate({
<<<<<<< HEAD
      where: { provider: { not: "DEMO" }, status: "REFUND" },
      _sum: { grossAmount: true },
      _count: { _all: true },
    }),
    prisma.payment.groupBy({
      by: ["status"],
      where: { provider: "DEMO" },
=======
      where: { status: "REFUND" },
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
      _sum: { grossAmount: true },
      _count: { _all: true },
    }),
    prisma.payment.findMany({
      include: {
        reservation: {
          include: { customer: { select: { fullName: true, phone: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.reservation.findMany({
      where: { status: { in: ["PENDING", "CONFIRMED"] } },
      include: { customer: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
  ]);
<<<<<<< HEAD
  const demoStatus = new Map(demoPayments.map((item) => [item.status, item]));
  const totalDemoValue = demoPayments.reduce(
    (total, item) => total + (item._sum.grossAmount?.toNumber() ?? 0),
    0,
  );
  const summary = [
    { label: "Pembayaran terverifikasi hari ini", value: formatMoney(paymentsToday._sum.grossAmount?.toNumber() ?? 0), detail: "Transaksi non-demo; settlement dan capture", icon: CircleDollarSign, tone: "green" as const },
    { label: "Menunggu pembayaran", value: formatMoney(pendingPayments._sum.grossAmount?.toNumber() ?? 0), detail: `${pendingPayments._count._all} transaksi non-demo`, icon: Clock3, tone: "gold" as const },
    { label: "Pengembalian dana", value: formatMoney(refundedPayments._sum.grossAmount?.toNumber() ?? 0), detail: `${refundedPayments._count._all} transaksi non-demo`, icon: RotateCcw, tone: "taupe" as const },
    { label: "Nilai simulasi DEMO", value: formatMoney(totalDemoValue), detail: `${demoPayments.reduce((total, item) => total + item._count._all, 0)} transaksi demo; bukan pendapatan`, icon: ShieldAlert, tone: "gold" as const },
    { label: "Simulasi berhasil", value: String(demoStatus.get("SETTLEMENT")?._count._all ?? 0), detail: "Transaksi DEMO settlement", icon: CircleDollarSign, tone: "green" as const },
    { label: "Simulasi ditolak", value: String(demoStatus.get("DENY")?._count._all ?? 0), detail: "Transaksi DEMO deny", icon: ShieldAlert, tone: "taupe" as const },
    { label: "Simulasi kedaluwarsa", value: String(demoStatus.get("EXPIRE")?._count._all ?? 0), detail: "Transaksi DEMO expire", icon: Clock3, tone: "taupe" as const },
=======
  const summary = [
    { label: "Pembayaran terverifikasi hari ini", value: formatMoney(paymentsToday._sum.grossAmount?.toNumber() ?? 0), detail: "Settlement dan capture", icon: CircleDollarSign, tone: "green" as const },
    { label: "Menunggu pembayaran", value: formatMoney(pendingPayments._sum.grossAmount?.toNumber() ?? 0), detail: `${pendingPayments._count._all} transaksi`, icon: Clock3, tone: "gold" as const },
    { label: "Pengembalian dana", value: formatMoney(refundedPayments._sum.grossAmount?.toNumber() ?? 0), detail: `${refundedPayments._count._all} transaksi refund`, icon: RotateCcw, tone: "taupe" as const },
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
  ];

  return (
    <section className="space-y-5">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#80603D]">Transaksi</p>
        <h1 className="mt-2 text-2xl font-semibold text-espresso sm:text-3xl">Pembayaran</h1>
<<<<<<< HEAD
        <p className="mt-2 text-sm text-taupe">Transaksi demo dipisahkan dari pembayaran dan pendapatan non-demo.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
=======
        <p className="mt-2 text-sm text-taupe">Ringkasan ini mengikuti status transaksi yang tercatat di sistem.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
        {summary.map((item) => <SummaryCard key={item.label} {...item} />)}
      </div>
<<<<<<< HEAD
      <PaymentManagement
        initialPayments={payments.map((payment) => ({
          id: payment.id,
          orderId: payment.orderId,
          status: payment.status,
          provider: payment.provider,
          grossAmount: payment.grossAmount.toNumber(),
          paymentType: payment.paymentType,
          createdAt: payment.createdAt.toISOString(),
          paidAt: payment.paidAt?.toISOString() ?? null,
          reservation: {
            code: payment.reservation.code,
            totalAmount: payment.reservation.totalAmount.toNumber(),
            customer: payment.reservation.customer
              ? { fullName: payment.reservation.customer.fullName, phone: payment.reservation.customer.phone }
              : null,
          },
        }))}
        reservations={reservations.map((reservation) => ({
          id: reservation.id,
          code: reservation.code,
          status: reservation.status,
          totalAmount: reservation.totalAmount.toNumber(),
          customer: { fullName: reservation.customer.fullName },
        }))}
      />
=======
      <div className="rounded-2xl border border-[#E3DACD] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="font-semibold text-espresso">Transaksi terbaru</h2>
          <p className="mt-1 text-sm text-taupe">Maksimal 200 transaksi terbaru ditampilkan.</p>
        </div>
        {payments.length === 0 ? (
          <p className="rounded-xl bg-[#FAF7F0] p-6 text-center text-sm text-taupe">Belum ada transaksi pembayaran.</p>
        ) : (
          <div className="overflow-x-auto">
<<<<<<< HEAD
            <table className="w-full min-w-[760px] text-left text-sm">
=======
            <table className="w-full min-w-[680px] text-left text-sm">
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
              <thead className="text-xs uppercase tracking-wide text-taupe">
                <tr className="border-b border-[#EEE8DE]">
                  <th scope="col" className="pb-3 pr-4">Order ID</th>
                  <th scope="col" className="pb-3 pr-4">Reservasi</th>
<<<<<<< HEAD
                  <th scope="col" className="pb-3 pr-4">Provider</th>
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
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
<<<<<<< HEAD
                    <td className="py-4 pr-4">
                      {payment.provider === "DEMO"
                        ? <StatusBadge tone="gold">DEMO · Simulasi</StatusBadge>
                        : payment.provider}
                    </td>
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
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
>>>>>>> origin/main
    </section>
  );
}
