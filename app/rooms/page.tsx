import { Suspense } from "react";
import { SiteHeader } from "@/src/components/public/site-header";
import { SiteFooter } from "@/src/components/public/site-footer";
import { RoomCard } from "@/src/components/public/room-card";
import { RoomSearchForm } from "@/src/components/public/room-search-form";
import { BookingRoomCard } from "@/src/components/public/booking-room-card";
import { getSession } from "@/src/lib/auth/session";
import { getHotelLocalDateString } from "@/src/lib/hotel/dates";
import { checkAvailability } from "@/src/lib/hotel/reservation-service";
import { prisma } from "@/src/lib/prisma";
import { connection } from "next/server";
import { BedDouble } from "lucide-react";
import Link from "next/link";

export const instant = false;

function RoomsPageFallback() {
  return (
    <div className="min-h-screen bg-ivory">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <div role="status" aria-live="polite" className="rounded-2xl border border-[#E3DACD] bg-white p-6 text-sm text-taupe">
          Memuat pilihan kamar...
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

type RoomSearchParams = {
  checkIn?: string | string[];
  checkOut?: string | string[];
  adults?: string | string[];
  children?: string | string[];
};

function singleValue(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function parseDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value
    ? null
    : parsed;
}

function parseGuestCount(value: string, minimum: number, maximum: number) {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= minimum && parsed <= maximum ? parsed : null;
}

export default function RoomsPage(props: {
  searchParams: Promise<RoomSearchParams>;
}) {
  return (
    <Suspense fallback={<RoomsPageFallback />}>
      <RoomsPageContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function RoomsPageContent({
  searchParams,
}: {
  searchParams: Promise<RoomSearchParams>;
}) {
  await connection();
  const params = await searchParams;
  const checkIn = singleValue(params.checkIn);
  const checkOut = singleValue(params.checkOut);
  const adultsValue = singleValue(params.adults) || "2";
  const childrenValue = singleValue(params.children) || "0";
  const adults = parseGuestCount(adultsValue, 1, 20);
  const children = parseGuestCount(childrenValue, 0, 20);
  const checkInDate = parseDate(checkIn);
  const checkOutDate = parseDate(checkOut);
  const today = getHotelLocalDateString();
  const hasSearch = Boolean(checkIn || checkOut);
  const totalGuests = adults !== null && children !== null ? adults + children : null;
  const validSearch = Boolean(
    checkInDate &&
    checkOutDate &&
    checkOutDate > checkInDate &&
    adults !== null &&
    children !== null &&
    totalGuests !== null &&
    totalGuests <= 20 &&
    checkIn >= today,
  );

  const roomTypes = await prisma.roomType.findMany({
    where: validSearch ? { capacity: { gte: totalGuests! } } : undefined,
    include: { facilities: { include: { facility: { select: { id: true, name: true } } } } },
    orderBy: { basePrice: "asc" },
  });
  const availability = validSearch && checkInDate && checkOutDate
    ? await Promise.all(
        roomTypes.map(async (roomType) => ({
          roomType,
          rooms: await checkAvailability(roomType.id, checkInDate, checkOutDate),
        })),
      )
    : [];
  const availableRoomCount = availability.reduce((count, result) => count + result.rooms.length, 0);
  const session = await getSession();
  const canBook = session?.role === "CUSTOMER";
  const extraServices = validSearch
    ? await prisma.extraService.findMany({
      where: { active: true },
      select: { id: true, name: true, description: true, price: true },
      orderBy: { name: "asc" },
    })
    : [];

  return (
    <div className="min-h-screen bg-ivory">
    <SiteHeader />
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="mb-7 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#80603D]">Pilihan menginap</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">Kamar &amp; suite</h1>
          <p className="mt-3 text-sm leading-6 text-taupe sm:text-base">
            Bandingkan kapasitas, luas kamar, dan harga sebelum memilih tanggal menginap.
          </p>
        </header>
        <div>
          <RoomSearchForm
            today={today}
            checkIn={checkIn}
            checkOut={checkOut}
            adults={adultsValue}
            childCount={childrenValue}
          />
        </div>
        {hasSearch && !validSearch && (
          <p role="alert" className="mt-5 rounded-xl border border-[#E8C9C4] bg-[#F7E5E2] p-4 text-sm leading-6 text-[#783B32]">
            Check-in harus hari ini atau setelahnya, check-out harus setelah check-in, dan jumlah tamu harus antara 1–20 orang.
          </p>
        )}
        {validSearch ? (
          <div className="mt-8">
            <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <p className="text-sm leading-6 text-taupe">
                Hasil untuk {totalGuests} tamu · {checkIn} sampai {checkOut}
              </p>
              <p className="text-sm font-semibold text-forest" aria-live="polite">
                {availableRoomCount} kamar tersedia
              </p>
            </div>
            {availableRoomCount > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {availability.flatMap(({ roomType, rooms }) =>
                  rooms.map((room) => (
                    <BookingRoomCard
                      key={room.id}
                      room={room}
                      roomType={{
                        name: roomType.name,
                        description: roomType.description,
                        basePrice: roomType.basePrice.toNumber(),
                        capacity: roomType.capacity,
                        sizeSqm: roomType.sizeSqm,
                        facilities: roomType.facilities.map(({ facility }) => facility.name),
                      }}
                      checkIn={checkIn}
                      checkOut={checkOut}
                      adults={adults!}
                      childCount={children!}
                      extraServices={extraServices.map((service) => ({
                        id: service.id,
                        name: service.name,
                        description: service.description,
                        price: service.price.toNumber(),
                      }))}
                      canBook={canBook}
                    />
                  )),
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E3DACD] bg-white p-6 sm:p-8">
                <h2 className="font-semibold text-espresso">
                  {roomTypes.length === 0
                    ? "Belum ada tipe kamar dengan kapasitas yang sesuai"
                    : "Tidak ada unit kamar yang tersedia untuk tanggal ini"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-taupe">
                  {roomTypes.length === 0
                    ? `Belum ada tipe kamar yang dapat menampung ${totalGuests} tamu. Ubah jumlah tamu untuk melihat pilihan lain.`
                    : `Tidak ada unit fisik untuk ${totalGuests} tamu yang tersedia dari ${checkIn} sampai ${checkOut}. Kamar dengan status operasional lain atau reservasi aktif pada rentang ini tidak ditampilkan.`}
                </p>
                <a href="#room-search" className="mt-4 inline-flex min-h-11 items-center rounded-md border border-[#D8CEBF] px-4 text-sm font-semibold text-forest hover:bg-[#FAF7F0]">
                  Ubah pencarian
                </a>
              </div>
            )}
          </div>
        ) : !hasSearch ? (
          roomTypes.length > 0 ? (
            <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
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
            <div className="mt-7 rounded-2xl border border-dashed border-[#D8CEBF] bg-white p-8 text-center sm:p-12">
              <BedDouble className="mx-auto text-forest" size={30} aria-hidden="true" />
              <h2 className="mt-4 text-lg font-semibold text-espresso">Pilihan kamar belum tersedia</h2>
              <p className="mt-2 text-sm leading-6 text-taupe">Silakan kembali lagi nanti untuk melihat tipe kamar.</p>
              <Link href="/rooms#room-search" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]">
                Ubah pencarian
              </Link>
            </div>
          )
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
