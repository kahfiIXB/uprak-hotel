import { notFound } from "next/navigation";
import { getSession } from "@/src/lib/auth/session";
import { getReservationAccessWhere, getCustomerReservationPaymentAccess } from "@/src/lib/payments/customer-payment";
import { isDemoPaymentEnabled } from "@/src/lib/payments/demo-payment";
import { prisma } from "@/src/lib/prisma";
import { DemoCheckout } from "@/src/components/demo-checkout";

export const instant = false;

function formatDate(value: Date) {
  return value.toLocaleDateString("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  });
}

export default async function DemoPaymentPage({
  params,
}: PageProps<"/demo-pay/[orderId]">) {
  const { orderId } = await params;
  if (!isDemoPaymentEnabled()) notFound();

  const session = await getSession();
  if (session && session.role !== "CUSTOMER") notFound();

  const paymentIdentity = await prisma.payment.findUnique({
    where: { orderId },
    select: { reservationId: true, provider: true },
  });
  if (!paymentIdentity || paymentIdentity.provider !== "DEMO") notFound();

  const access = await getCustomerReservationPaymentAccess(paymentIdentity.reservationId);
  if (!access) notFound();
  const accessWhere = getReservationAccessWhere(access);
  const payment = await prisma.payment.findFirst({
    where: {
      orderId,
      provider: "DEMO",
      reservation: { is: accessWhere },
    },
    select: {
      orderId: true,
      status: true,
      grossAmount: true,
      paymentType: true,
      createdAt: true,
      expiresAt: true,
      reservation: {
        select: {
          id: true,
          code: true,
          status: true,
          checkIn: true,
          checkOut: true,
          room: {
            select: {
              roomNumber: true,
              roomType: { select: { name: true } },
            },
          },
        },
      },
    },
  });
  if (!payment) notFound();

  return (
    <main className="min-h-screen bg-ivory px-5 py-10 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80603D]">Velora</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">Velora Demo Pay</h1>
        <p className="mt-2 text-sm text-taupe">Halaman checkout untuk simulasi pembayaran UPRAK.</p>
        <DemoCheckout
          payment={{
            orderId: payment.orderId,
            status: payment.status,
            grossAmount: payment.grossAmount.toNumber(),
            paymentType: payment.paymentType,
            expiresAt: payment.expiresAt?.toISOString() ?? null,
          }}
          reservation={{
            id: payment.reservation.id,
            code: payment.reservation.code,
            status: payment.reservation.status,
            checkIn: formatDate(payment.reservation.checkIn),
            checkOut: formatDate(payment.reservation.checkOut),
            room: payment.reservation.room
              ? `${payment.reservation.room.roomType.name} · Kamar ${payment.reservation.room.roomNumber}`
              : "Informasi kamar belum tersedia",
          }}
        />
      </div>
    </main>
  );
}
