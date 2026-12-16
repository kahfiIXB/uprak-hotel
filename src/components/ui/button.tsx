import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline";
};

export function Button({
  className = "",
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  const variants = {
    primary: "bg-forest text-white hover:bg-[#1E3A30]",
    secondary: "bg-champagne text-espresso hover:bg-[#DDCCB3]",
    outline: "border border-[#D8CEBF] bg-white text-espresso hover:bg-[#FAF7F0]",
  };

  return (
    <button
      type={type}
      className={`inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
