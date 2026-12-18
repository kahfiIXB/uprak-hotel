import { RoomBookingButton } from "./room-booking-button";

type BookingRoomCardProps = {
  room: {
    id: string;
    roomNumber: string;
    floor: number | null;
  };
  roomType: {
    name: string;
    description: string | null;
    basePrice: number;
    capacity: number;
    sizeSqm: number | null;
    facilities: string[];
  };
  checkIn: string;
  checkOut: string;
  adults: number;
  childCount: number;
  extraServices: Array<{ id: string; name: string; description: string | null; price: number }>;
  canBook: boolean;
};

export function BookingRoomCard({
  room,
  roomType,
  checkIn,
  checkOut,
  adults,
  childCount,
  extraServices,
  canBook,
}: BookingRoomCardProps) {
  const nights = Math.round(
    (new Date(`${checkOut}T00:00:00.000Z`).getTime() -
      new Date(`${checkIn}T00:00:00.000Z`).getTime()) /
      86400000,
  );
  const total = roomType.basePrice * nights;
  const searchParams = new URLSearchParams({
    checkIn,
    checkOut,
    adults: String(adults),
    children: String(childCount),
  });
  const returnTo = `/rooms?${searchParams.toString()}#room-search`;
  const signInHref = `/login?returnTo=${encodeURIComponent(returnTo)}`;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#E3DACD] bg-white shadow-[0_12px_32px_rgba(51,44,37,0.06)]">
      <div
        role="img"
        aria-label={`Foto ilustrasi ${roomType.name}`}
        className="h-44 rounded-t-2xl bg-cover bg-center"
        style={{ backgroundImage: `linear-gradient(0deg, rgba(51,44,37,0.22), rgba(51,44,37,0.02)), url('${roomType.name.toLowerCase().includes("suite") ? "/images/room-suite.webp" : "/images/room-deluxe.webp"}')` }}
      />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#80603D]">{roomType.name}</p>
          <h2 className="mt-2 text-xl font-semibold text-espresso">Kamar {room.roomNumber}</h2>
        </div>
        <span className="shrink-0 rounded-full bg-[#E7F0EB] px-3 py-1 text-xs font-semibold text-forest">
          Tersedia
        </span>
      </div>
      {(roomType.description || room.floor !== null) && (
        <p className="mt-3 text-sm leading-6 text-taupe">
          {roomType.description}
          {room.floor !== null ? `${roomType.description ? " · " : ""}Lantai ${room.floor}` : ""}
        </p>
      )}
      <p className="mt-3 text-sm text-taupe">
        Maks. {roomType.capacity} tamu{roomType.sizeSqm ? ` · ${roomType.sizeSqm} m²` : ""}
      </p>
      {roomType.facilities.length > 0 && (
        <ul aria-label="Fasilitas kamar" className="mt-3 flex flex-wrap gap-2">
          {roomType.facilities.map((facility) => (
            <li key={facility} className="list-none rounded-full bg-[#E7F0EB] px-2.5 py-1 text-xs font-medium text-forest">
              {facility}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-5 border-t border-[#EEE8DE] pt-4">
        <p className="text-sm text-taupe">
          Rp{roomType.basePrice.toLocaleString("id-ID")} × {nights} malam
        </p>
        <p className="mt-1 text-lg font-semibold text-espresso">
          Total Rp{total.toLocaleString("id-ID")}
        </p>
      </div>
      <div className="mt-auto pt-5">
        <RoomBookingButton
          roomId={room.id}
          checkIn={checkIn}
          checkOut={checkOut}
          adults={adults}
          childCount={childCount}
          baseTotal={total}
          extraServices={extraServices}
          isGuest={!canBook}
          signInHref={signInHref}
        />
      </div>
      </div>
    </article>
  );
}
