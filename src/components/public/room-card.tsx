import Link from "next/link";
import { BedDouble, Ruler, Users, ArrowUpRight } from "lucide-react";

type RoomCardProps = {
  name: string;
  price: string;
  description: string | null;
  capacity: number;
  sizeSqm: number | null;
  facilities: string[];
  color: string;
  imageUrl?: string;
};

export function RoomCard({ name, price, description, capacity, sizeSqm, facilities, color, imageUrl }: RoomCardProps) {
  return (
    <article className="group rounded-2xl border border-[#E3DACD] bg-white shadow-[0_12px_32px_rgba(51,44,37,0.06)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(51,44,37,0.11)] motion-reduce:transform-none motion-reduce:transition-none">
      <div
        aria-label={`Foto ilustrasi ${name}`}
        role="img"
        className={`relative h-44 overflow-hidden rounded-t-2xl bg-cover bg-center ${color}`}
        style={imageUrl ? { backgroundImage: `linear-gradient(0deg, rgba(51,44,37,0.28), rgba(51,44,37,0.04)), url('${imageUrl}')` } : undefined}
      >
        {!imageUrl && (
          <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border border-white/50 bg-white/30 text-forest shadow-sm backdrop-blur-sm">
            <BedDouble size={30} strokeWidth={1.5} />
          </span>
        )}
        <span className="absolute bottom-4 left-5 text-xs font-semibold uppercase tracking-[0.18em] text-white drop-shadow">
          Kamar & suite
        </span>
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-espresso">{name}</h3>
            {description && <p className="mt-2 line-clamp-3 text-sm leading-6 text-taupe">{description}</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#EEE8DE] pt-4 text-sm text-taupe">
          <span className="inline-flex items-center gap-2">
            <Users size={16} aria-hidden="true" className="text-forest" />
            Maks. {capacity} tamu
          </span>
          {sizeSqm !== null && (
            <span className="inline-flex items-center gap-2">
              <Ruler size={16} aria-hidden="true" className="text-forest" />
              {sizeSqm} m²
            </span>
          )}
        </div>
        {facilities.length > 0 && (
          <ul aria-label="Fasilitas kamar" className="mt-3 flex flex-wrap gap-2">
            {facilities.map((facility) => (
              <li key={facility} className="list-none rounded-full bg-[#E7F0EB] px-2.5 py-1 text-xs font-medium text-forest">
                {facility}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-taupe">Harga per malam</p>
            <p className="mt-1 font-semibold text-espresso">{price}</p>
          </div>
          <Link
            href="/rooms#room-search"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-[#1D3D32]"
          >
            Cari kamar
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
