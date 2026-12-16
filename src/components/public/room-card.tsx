import { Users, Wifi, Coffee } from "lucide-react";

type RoomCardProps = {
  name: string;
  price: string;
  description: string;
  color: string;
};

export function RoomCard({ name, price, description, color }: RoomCardProps) {
  return (
    <article className="overflow-hidden rounded-xl border border-[#E3DACD] bg-white">
      <div className={`h-44 ${color}`} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div><h3 className="text-lg font-semibold">{name}</h3><p className="mt-2 text-sm leading-6 text-taupe">{description}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-taupe">
          <span className="flex items-center gap-1"><Users size={14} />2–3 tamu</span>
          <span className="flex items-center gap-1"><Wifi size={14} />Wi-Fi</span>
          <span className="flex items-center gap-1"><Coffee size={14} />Sarapan</span>
        </div>
        <div className="mt-5 flex items-end justify-between">
          <div><p className="text-xs text-taupe">mulai dari</p><p className="font-semibold">{price}</p></div>
          <a href="/register" className="h-10 rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-white">Lihat kamar</a>
        </div>
      </div>
    </article>
  );
}
