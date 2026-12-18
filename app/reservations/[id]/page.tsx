import { notFound } from "next/navigation";
import { getSession } from "@/src/lib/auth/session";
import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";
import { CustomerReservationDetail } from "@/src/components/customer-reservations";
import { hasGuestReservationAccess } from "@/src/lib/hotel/guest-reservation-access";
<<<<<<< HEAD
import { getBankTransferDetails } from "@/src/lib/payments/bank-transfer";
=======
<<<<<<< HEAD
import { isDemoPaymentEnabled } from "@/src/lib/payments/demo-payment";
=======
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main

export const instant = false;

export default async function ReservationDetailPage({
  params,
}: PageProps<"/reservations/[id]">) {
  const { id } = await params;
  const session = await getSession();
  const hasGuestAccess = await hasGuestReservationAccess(id);
  if (session?.role !== "CUSTOMER" && !hasGuestAccess) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80603D] sm:text-sm">
            {hasGuestAccess ? "Reservasi tamu" : "Akun customer"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">Detail reservasi</h1>
          <p className="mt-2 text-sm leading-6 text-taupe">
            {hasGuestAccess
              ? "Informasi reservasi tamu dan status pembayarannya."
              : "Informasi reservasi yang terhubung dengan akun Anda."}
          </p>
        </header>
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> origin/main
        <CustomerReservationDetail
          key={id}
          reservationId={id}
          isGuest={hasGuestAccess}
<<<<<<< HEAD
          bankTransferDetails={getBankTransferDetails()}
        />
=======
          demoPaymentEnabled={isDemoPaymentEnabled()}
        />
=======
        <CustomerReservationDetail key={id} reservationId={id} isGuest={hasGuestAccess} />
>>>>>>> 9942c843287760544f5cb5ac181df4588cc5e497
>>>>>>> origin/main
      </main>
      <SiteFooter />
    </div>
  );
}
