export default function ReservationsLoading() {
  return (
    <main className="min-h-screen bg-ivory px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <div role="status" aria-live="polite" className="rounded-3xl border border-[#E3DACD] bg-white p-6 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-8">
          <span className="text-sm font-medium text-taupe">Memuat halaman reservasi...</span>
          <div aria-hidden="true" className="mt-5 grid gap-3 sm:grid-cols-3">
            <span className="h-3 animate-pulse rounded bg-[#EEE8DE] motion-reduce:animate-none" />
            <span className="h-3 animate-pulse rounded bg-[#EEE8DE] motion-reduce:animate-none" />
            <span className="h-3 animate-pulse rounded bg-[#EEE8DE] motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </main>
  );
}
