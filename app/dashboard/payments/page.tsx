import { requireRole } from "@/src/lib/auth/authorization";
import { SummaryCard } from "@/src/components/dashboard/summary-card";
import { prisma } from "@/src/lib/prisma";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
import { CircleDollarSign, Clock3, RotateCcw } from "lucide-react";
import { PaymentManagement } from "@/src/components/dashboard/payment-management";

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
  const [paymentsToday, pendingPayments, refundedPayments, payments, reservations] = await Promise.all([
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
    </section>
  );
}
