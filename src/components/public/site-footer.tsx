import Link from "next/link";
import { ArrowUpRight, Hotel } from "lucide-react";

const navigationLinks = [
  { href: "/", label: "Beranda" },
  { href: "/rooms", label: "Kamar & suite" },
  { href: "/facilities", label: "Fasilitas" },
  { href: "/gallery", label: "Galeri" },
];

export function SiteFooter() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-[#B58B58]/35 bg-[#1D3D32] text-[#F6F1E8]">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_82%_0%,rgba(181,139,88,0.2),transparent_38%)]"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-36 -left-20 -z-10 h-72 w-72 rounded-full border border-white/10"
      />
      <div className="mx-auto max-w-7xl px-5 pb-6 pt-12 sm:px-8 sm:pt-16">
        <div className="grid gap-10 border-b border-white/15 pb-10 md:grid-cols-[1.3fr_0.7fr_1fr] md:gap-12">
          <div>
            <Link href="/" aria-label="VELORA - beranda" className="inline-flex min-h-11 items-center gap-3 rounded-md">
              <span className="grid h-11 w-11 place-items-center rounded-full border border-[#B58B58]/70 bg-white/5 text-[#E7D8C3]">
                <Hotel size={19} aria-hidden="true" />
              </span>
              <span className="text-sm font-semibold tracking-[0.16em]">VELORA</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[#D5DFD9]">
              Ruang nyaman untuk beristirahat dan menikmati waktu selama perjalanan Anda.
            </p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#D7B98D]">
              Modern Boutique Hotel
            </p>
          </div>

          <nav aria-label="Navigasi footer" className="md:justify-self-center">
            <h2 className="text-sm font-semibold text-white">Jelajahi</h2>
            <ul className="mt-3 grid gap-1">
              {navigationLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-10 items-center rounded-sm pr-2 text-sm text-[#D5DFD9] hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D7B98D]">
              Rencanakan kunjungan
            </p>
            <h2 className="mt-2 text-lg font-semibold text-white">Temukan kamar yang sesuai</h2>
            <p className="mt-2 text-sm leading-6 text-[#D5DFD9]">
              Jelajahi pilihan kamar dan mulai pencarian berdasarkan tanggal menginap Anda.
            </p>
            <Link
              href="/rooms#room-search"
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-[#E7D8C3] px-4 text-sm font-semibold text-[#25483B] hover:bg-white"
            >
              Cari kamar
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-5 text-xs text-[#D5DFD9] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; VELORA</p>
          <p>Keramahan hangat, untuk perjalanan yang lebih nyaman.</p>
        </div>
      </div>
    </footer>
  );
}
