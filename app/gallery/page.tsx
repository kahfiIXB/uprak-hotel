import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";

export const instant = false;

export default function GalleryPage() {
  const items = [
    { src: "/images/zifi-hotel-hero.webp", alt: "Kamar dan pemandangan hotel" },
    { src: "/images/room-deluxe.webp", alt: "Kamar deluxe" },
    { src: "/images/room-suite.webp", alt: "Suite hotel" },
    { src: "/images/pool.webp", alt: "Kolam renang hotel" },
    { src: "/images/spa.webp", alt: "Area spa dan relaksasi" },
    { src: "/images/room-suite.webp", alt: "Interior ruang istirahat" },
  ];
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <SiteHeader />
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Suasana ZIFI</p>
          <h1 className="mt-2 text-4xl font-semibold">Galeri</h1>
          <div className="mt-8 grid auto-rows-[220px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => (
              <figure
                key={item.src + index}
                className={`relative overflow-hidden rounded-xl bg-cover bg-center ${index === 0 ? "sm:row-span-2" : ""}`}
                style={{ backgroundImage: `linear-gradient(0deg, rgba(51,44,37,0.28), transparent 55%), url('${item.src}')` }}
              >
                <figcaption className="absolute bottom-4 left-4 right-4 text-sm font-semibold text-white drop-shadow">{item.alt}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
