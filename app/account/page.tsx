import Link from "next/link";
import { requireRole } from "@/src/lib/auth/authorization";
import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";
import { RoomSearchForm } from "@/src/components/public/room-search-form";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";

export const instant = false;

export default async function AccountPage() {
  const session = await requireRole(["CUSTOMER"]);
  const today = getHotelLocalDateString();

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <section className="overflow-hidden rounded-3xl border border-[#E3DACD] bg-[radial-gradient(ellipse_at_95%_0%,rgba(231,216,195,0.65),transparent_38%),linear-gradient(135deg,#FFFFFF_0%,#FBF8F2_100%)] p-5 shadow-[0_16px_40px_rgba(51,44,37,0.06)] sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80603D] sm:text-sm">Dashboard customer</p>
              <h1 className="mt-2 break-words text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
                Selamat datang, {session.name}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-taupe sm:text-base">
                Cari kamar berdasarkan tanggal menginap dan jumlah tamu, lalu pilih kamar yang sesuai.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/reservations"
                className="inline-flex min-h-11 items-center rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]"
              >
                Riwayat reservasi
              </Link>
              <Link
                href="/account/feedback"
                className="inline-flex min-h-11 items-center rounded-md border border-[#D8CEBF] bg-white px-4 text-sm font-semibold text-forest hover:bg-[#FAF7F0]"
              >
                Komplain &amp; ulasan
              </Link>
            </div>
          </div>
        </section>
        <section className="mt-6 rounded-3xl border border-[#E3DACD] bg-white p-5 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:mt-8 sm:p-8">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#80603D] sm:text-sm">Pemesanan kamar</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">Rencanakan masa inap Anda</h2>
          </div>
          <RoomSearchForm today={today} />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEE8DE] pt-4">
            <p className="text-sm text-taupe">
              Hasil pencarian menampilkan ketersediaan, kapasitas, dan estimasi harga kamar.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/rooms" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest underline underline-offset-2">
                Lihat semua tipe kamar
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
