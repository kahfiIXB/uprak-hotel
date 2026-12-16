type StatusBadgeProps = {
  children: React.ReactNode;
  tone?: "green" | "gold" | "taupe" | "red";
};

export function StatusBadge({ children, tone = "taupe" }: StatusBadgeProps) {
  const tones = {
    green: "bg-[#E7F0EB] text-[#25483B]",
    gold: "bg-[#F4EBDD] text-[#80603D]",
    taupe: "bg-[#EEE8DE] text-[#66594C]",
    red: "bg-[#F7E5E2] text-[#783B32]",
  };

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}
