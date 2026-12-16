import { SiteHeader } from "@/src/components/public/site-header";
import { RoomCard } from "@/src/components/public/room-card";
import { prisma } from "@/src/lib/prisma";

export const instant = false;

export default async function RoomsPage() {
  const roomTypes = await prisma.roomType.findMany({
    orderBy: { basePrice: "asc" },
  });
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Menginap dengan tenang</p>
        <h1 className="mt-2 text-4xl font-semibold">Kamar & Suite</h1>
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
      </section>
    </main>
  );
}
