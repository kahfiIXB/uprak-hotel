import Link from "next/link";
import { requireRole } from "@/src/lib/auth/authorization";
import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";
import { CustomerReservationList } from "@/src/components/customer-reservations";

export const instant = false;

export default async function ReservationsPage() {
  await requireRole(["CUSTOMER"]);

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80603D] sm:text-sm">Akun customer</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">Riwayat reservasi</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-taupe sm:text-base">
              Lihat status, tanggal menginap, dan rincian reservasi Anda.
            </p>
          </div>
          <Link href="/account" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">
            Kembali ke akun
          </Link>
        </div>
        <section aria-label="Daftar reservasi customer">
          <CustomerReservationList />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
