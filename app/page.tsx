import Link from "next/link";
import { SiteHeader } from "@/src/components/public/site-header";
import { RoomCard } from "@/src/components/public/room-card";
import { RoomSearchForm } from "@/src/components/public/room-search-form";
import { SiteFooter } from "@/src/components/public/site-footer";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
import { ArrowRight, BedDouble } from "lucide-react";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function Home() {
  const roomTypes = await prisma.roomType.findMany({
    include: { facilities: { include: { facility: { select: { id: true, name: true } } } } },
    orderBy: { basePrice: "asc" },
    take: 3,
  });
  return (
    <div className="min-h-screen bg-ivory">
      <SiteHeader />
      <main>
        <section className="relative isolate flex min-h-[460px] items-center overflow-hidden bg-[#332C25] sm:min-h-[520px]">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-[center_55%]"
            style={{ backgroundImage: "url('/images/zifi-hotel-hero.webp')" }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(90deg,rgba(25,31,27,0.86)_0%,rgba(25,31,27,0.62)_55%,rgba(25,31,27,0.24)_100%)]"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgba(25,31,27,0.36),transparent_55%)]" />
          <div className="relative mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E7D8C3] sm:text-sm">
                ZIFI · Modern Boutique Hotel
              </p>
              <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Ruang nyaman untuk perjalanan Anda.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/85 sm:text-lg">
                Jelajahi pilihan kamar dan informasi ZIFI untuk rencana menginap Anda.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/rooms" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[#25483B] px-5 text-sm font-semibold text-white transition hover:bg-[#1D3D32]">
                  Jelajahi kamar
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link href="#about-zifi-hotel" className="inline-flex min-h-12 items-center rounded-md border border-white/60 px-5 text-sm font-semibold text-white transition hover:bg-white/10">
                  Tentang ZIFI
                </Link>
              </div>
            </div>
          </div>
          <a
            href="https://unsplash.com/photos/bed-beside-window-gwV9eklemSg"
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-3 right-4 text-[10px] text-white/75 underline decoration-white/40 underline-offset-2 sm:right-8"
          >
            Foto ilustrasi · Febrian Zakaria / Unsplash
          </a>
        </section>
        <section className="bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Pilihan kamar</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">Temukan ruang istirahat Anda</h2>
              </div>
              <Link href="/rooms" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest hover:underline">
                Lihat semua tipe kamar
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6">
              <RoomSearchForm today={getHotelLocalDateString()} />
            </div>
            {roomTypes.length > 0 ? (
              <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {roomTypes.map((roomType, index) => (
                  <RoomCard
                    key={roomType.id}
                    name={roomType.name}
                    price={`Rp${roomType.basePrice.toNumber().toLocaleString("id-ID")}`}
                    description={roomType.description}
                    capacity={roomType.capacity}
                    sizeSqm={roomType.sizeSqm}
                    facilities={roomType.facilities.map(({ facility }) => facility.name)}
                    imageUrl={index % 2 === 0 ? "/images/room-deluxe.webp" : "/images/room-suite.webp"}
                    color={index % 2 === 0
                      ? "bg-[linear-gradient(135deg,#E7D8C3,#A8B69E)]"
                      : "bg-[linear-gradient(135deg,#CDBCA6,#8A9B8B)]"}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-7 rounded-2xl border border-dashed border-[#D8CEBF] bg-[#FBF9F5] p-8 text-center sm:p-12">
                <BedDouble className="mx-auto text-forest" size={30} aria-hidden="true" />
                <h3 className="mt-4 text-lg font-semibold text-espresso">Pilihan kamar belum tersedia</h3>
                <p className="mt-2 text-sm leading-6 text-taupe">Silakan kembali lagi nanti untuk melihat tipe kamar.</p>
              </div>
            )}
          </div>
        </section>
        <section id="about-zifi-hotel" aria-labelledby="about-zifi-hotel-title" className="border-t border-[#E7DECF] bg-[#FBF8F2] py-12 sm:py-16">
          <div className="mx-auto grid max-w-7xl gap-7 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Tentang ZIFI</p>
              <h2 id="about-zifi-hotel-title" className="mt-2 text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
                Kenali ZIFI dan rencanakan masa inap Anda.
              </h2>
            </div>
            <div className="rounded-2xl border border-[#E3DACD] bg-white p-6 shadow-[0_12px_32px_rgba(51,44,37,0.05)] sm:p-8">
              <p className="text-sm leading-7 text-taupe sm:text-base">
                ZIFI mengusung konsep Modern Boutique Hotel. Jelajahi tipe kamar dan fasilitas yang tersedia untuk membantu Anda merencanakan masa inap sebelum melakukan reservasi.
              </p>
              <Link href="/facilities" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-forest hover:underline">
                Kenali fasilitas
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
