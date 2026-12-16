import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";

export default function GalleryPage() {
  const items = [
    "bg-[linear-gradient(135deg,#DCCCAD,#94A18C)]",
    "bg-[linear-gradient(135deg,#BDAA90,#63766C)]",
    "bg-[linear-gradient(135deg,#E7D8C3,#C59E72)]",
    "bg-[linear-gradient(135deg,#AAB89F,#4F6659)]",
    "bg-[linear-gradient(135deg,#E2D3BC,#8C7462)]",
    "bg-[linear-gradient(135deg,#8FA59A,#4A554E)]",
  ];
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <SiteHeader />
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Suasana VELORA</p>
          <h1 className="mt-2 text-4xl font-semibold">Galeri</h1>
          <div className="mt-8 grid auto-rows-[220px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => <div key={item} className={`${item} rounded-xl ${index === 0 ? "sm:row-span-2" : ""}`} />)}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
