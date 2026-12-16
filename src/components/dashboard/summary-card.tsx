import type { LucideIcon } from "lucide-react";

type SummaryCardProps = {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone: "green" | "gold" | "taupe";
};

export function SummaryCard({ label, value, detail, icon: Icon, tone }: SummaryCardProps) {
  const tones = {
    green: "bg-[#E7F0EB] text-forest",
    gold: "bg-[#F4EBDD] text-[#80603D]",
    taupe: "bg-[#EEE8DE] text-taupe",
  };

  return (
    <article className="rounded-xl border border-[#E3DACD] bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-taupe">{label}</p>
          <p className="mt-2 text-2xl font-semibold">{value}</p>
        </div>
        <span className={`grid h-10 w-10 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-4 text-xs font-semibold text-taupe">{detail}</p>
    </article>
  );
}
