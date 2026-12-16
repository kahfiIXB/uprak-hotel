"use client";

import { Menu } from "lucide-react";
import { useState } from "react";
import { LogoutButton } from "@/src/components/auth/logout-button";
import Link from "next/link";

type DashboardHeaderProps = {
  name: string;
  role: string;
};

export function DashboardHeader({ name, role }: DashboardHeaderProps) {
  const [open, setOpen] = useState(false);
  const links = [
    ["/dashboard", "Ringkasan"],
    ["/dashboard/rooms", "Kamar"],
    ["/dashboard/reservations", "Reservasi"],
    ...(["ADMIN", "MANAGER"].includes(role)
      ? [
          ["/dashboard/customers", "Customer"],
          ["/dashboard/payments", "Pembayaran"],
          ["/dashboard/reports", "Laporan"],
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E3DACD] bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        aria-label="Buka menu"
        onClick={() => setOpen((value) => !value)}
        className="grid h-10 w-10 place-items-center rounded-md border border-[#E3DACD] lg:hidden"
      >
        <Menu size={20} />
      </button>
      {open && (
        <nav className="absolute left-4 right-4 top-14 rounded-xl border border-[#E3DACD] bg-white p-2 shadow-xl lg:hidden">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2 text-sm font-semibold hover:bg-[#FAF7F0]"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      <div className="ml-auto flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold">{name}</p>
          <p className="text-xs text-taupe">{role}</p>
        </div>
        <LogoutButton />
      </div>
    </header>
  );
}
