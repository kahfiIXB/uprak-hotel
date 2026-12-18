import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";
import { Coffee, Dumbbell, Waves, Wifi } from "lucide-react";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function FacilitiesPage() {
  const facilities = await prisma.facility.findMany({ orderBy: { name: "asc" } });
  const iconFor = (index: number) => [Wifi, Coffee, Waves, Dumbbell][index % 4];
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Kenikmatan sehari-hari</p>
        <h1 className="mt-2 text-4xl font-semibold">Fasilitas hotel</h1>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {facilities.map((facility, index) => {
            const Icon = iconFor(index);
            return (
            <article key={facility.id} className="overflow-hidden rounded-xl border border-[#E3DACD] bg-white">
              <div
                role="img"
                aria-label={`Gambar fasilitas ${facility.name}`}
                className="h-36 bg-cover bg-center"
                style={{ backgroundImage: `linear-gradient(0deg, rgba(51,44,37,0.18), transparent), url('${index % 2 === 0 ? "/images/pool.webp" : "/images/spa.webp"}')` }}
              />
              <div className="p-6">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-champagne text-forest"><Icon size={20} /></span>
              <h2 className="mt-4 text-xl font-semibold">{facility.name}</h2>
              <p className="mt-2 text-sm text-taupe">Fasilitas tersedia untuk tamu VELORA.</p>
              </div>
            </article>
            );
          })}
        </div>
      </section>
      </main>
      <SiteFooter />
    </div>
  );
}
