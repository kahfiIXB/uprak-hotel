import { SiteHeader } from "@/src/components/public/site-header";
import { RoomCard } from "@/src/components/public/room-card";
import { MapPin, Star } from "lucide-react";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function Home() {
  const roomTypes = await prisma.roomType.findMany({
    orderBy: { basePrice: "asc" },
    take: 3,
  });
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-16">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.22em] text-gold"><MapPin size={16} />Pusat kota · Indonesia</p>
          <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.08] sm:text-6xl">Hangatkan perjalanan Anda.</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-taupe sm:text-lg">Ketenangan boutique, layanan hangat, dan kenyamanan modern untuk setiap perjalanan berharga.</p>
          <div className="mt-8 grid max-w-2xl gap-3 rounded-xl border border-[#E3DACD] bg-white p-3 shadow-sm sm:grid-cols-[1fr_1fr_1fr_auto]">
            <label className="px-2 text-xs font-semibold text-taupe">Check-in<input type="date" className="mt-1 h-9 w-full text-sm text-espresso outline-none" /></label>
            <label className="px-2 text-xs font-semibold text-taupe">Check-out<input type="date" className="mt-1 h-9 w-full text-sm text-espresso outline-none" /></label>
            <label className="px-2 text-xs font-semibold text-taupe">Tamu<select className="mt-1 h-9 w-full text-sm outline-none"><option>2 tamu</option><option>1 tamu</option><option>3 tamu</option></select></label>
            <a href="/rooms" className="h-11 rounded-md bg-forest px-5 py-3 text-center text-sm font-semibold text-white sm:self-end">Cari kamar</a>
          </div>
        </div>
        <div className="relative min-h-[390px] overflow-hidden rounded-[28px] bg-[linear-gradient(145deg,#D9CBB6,#7B927F)] shadow-[0_24px_60px_rgba(51,44,37,0.12)]">
          <div className="absolute bottom-6 left-6 rounded-xl border border-white/30 bg-white/90 p-4 backdrop-blur">
            <div className="flex items-center gap-1 text-gold"><Star size={14} fill="currentColor" /><Star size={14} fill="currentColor" /><Star size={14} fill="currentColor" /><Star size={14} fill="currentColor" /><Star size={14} fill="currentColor" /></div>
            <p className="mt-2 text-sm font-semibold">4.8 dari 126 tamu</p>
          </div>
        </div>
      </section>
      <section className="border-y border-[#E7DECF] bg-white py-14">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex items-end justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Pilihan tamu</p><h2 className="mt-2 text-3xl font-semibold">Kamar pilihan</h2></div><a href="/rooms" className="hidden text-sm font-semibold text-forest sm:block">Lihat semua</a></div>
          <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {roomTypes.map((roomType, index) => (
              <RoomCard
                key={roomType.id}
                name={roomType.name}
                price={`Rp${roomType.basePrice.toNumber().toLocaleString("id-ID")} / malam`}
                description={roomType.description ?? `${roomType.capacity} tamu${roomType.sizeSqm ? ` · ${roomType.sizeSqm} m²` : ""}`}
                color={index % 2 === 0 ? "bg-[linear-gradient(135deg,#E7D8C3,#A8B69E)]" : "bg-[linear-gradient(135deg,#CDBCA6,#667B6F)]"}
              />
            ))}
          </div>
        </div>
      </section>
      <footer className="bg-forest py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div><p className="font-semibold">UPRAK HOTEL</p><p className="mt-2 text-sm text-[#C9D7D1]">Pusat Kota · 08.00–22.00 WIB</p></div>
          <nav className="flex gap-5 text-sm"><a href="/rooms">Kamar</a><a href="/facilities">Fasilitas</a><a href="/gallery">Galeri</a></nav>
        </div>
      </footer>
    </main>
  );
}
