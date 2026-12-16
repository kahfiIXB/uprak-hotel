import Link from "next/link";
import { Hotel } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="border-b border-[#E7DECF] bg-ivory/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-forest text-white"><Hotel size={17} /></span>
          UPRAK HOTEL
        </Link>
        <nav aria-label="Navigasi utama" className="hidden items-center gap-7 text-sm font-semibold md:flex">
          <Link href="/rooms" className="hover:text-gold">Kamar</Link>
          <Link href="/facilities" className="hover:text-gold">Fasilitas</Link>
          <Link href="/gallery" className="hover:text-gold">Galeri</Link>
          <Link href="/login" className="rounded-md border border-[#D8CEBF] px-4 py-2 hover:bg-white">Masuk</Link>
          <Link href="/register" className="rounded-md bg-forest px-4 py-2 text-white">Daftar</Link>
        </nav>
        <Link href="/login" className="rounded-md border border-[#D8CEBF] px-3 py-2 text-sm font-semibold md:hidden">Masuk</Link>
      </div>
    </header>
  );
}
