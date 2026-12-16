import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <section className="text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">403</p>
        <h1 className="mt-2 text-3xl font-semibold">Akses ditolak</h1>
        <Link href="/login" className="mt-6 inline-flex h-11 items-center rounded-md bg-forest px-5 text-sm font-semibold text-white">
          Kembali ke login
        </Link>
      </section>
    </main>
  );
}
