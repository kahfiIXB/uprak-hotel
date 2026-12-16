type StatusBadgeProps = {
  children: React.ReactNode;
  tone?: "green" | "gold" | "taupe" | "red";
};

export function StatusBadge({ children, tone = "taupe" }: StatusBadgeProps) {
  const tones = {
    green: "bg-[#E7F0EB] text-[#25483B]",
    gold: "bg-[#F4EBDD] text-[#80603D]",
    taupe: "bg-[#EEE8DE] text-[#796B5D]",
    red: "bg-[#F7E5E2] text-[#9A4B40]",
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}
