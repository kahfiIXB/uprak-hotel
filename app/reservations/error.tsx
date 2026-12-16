"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Hotel } from "lucide-react";

export default function ReservationsError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Customer reservations page failed to render", error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_50%_0%,rgba(231,216,195,0.55),transparent_50%),#F6F1E8] px-5 py-12">
      <section role="alert" className="w-full max-w-lg rounded-3xl border border-[#E3DACD] bg-white p-6 text-center shadow-[0_20px_50px_rgba(51,44,37,0.1)] sm:p-8">
        <Link href="/" aria-label="VELORA - Beranda" className="mx-auto inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-espresso">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-forest text-white">
            <Hotel size={17} aria-hidden="true" />
          </span>
          VELORA
        </Link>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-espresso">Halaman reservasi belum dapat dimuat</h1>
        <p className="mt-3 text-sm leading-6 text-[#66594C]">
          Terjadi kendala saat membuka halaman. Silakan coba kembali atau kembali ke akun Anda.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={retry}
            className="min-h-11 rounded-md bg-forest px-5 text-sm font-semibold text-white hover:bg-[#1D3D32]"
          >
            Coba lagi
          </button>
          <Link
            href="/account"
            className="inline-flex min-h-11 items-center rounded-md border border-[#D8CEBF] px-5 text-sm font-semibold text-forest hover:bg-[#FAF7F0]"
          >
            Kembali ke akun
          </Link>
        </div>
      </section>
    </main>
  );
}
