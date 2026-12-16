"use client";

import type { Role } from "@prisma/client";
import {
  BedDouble,
  CalendarDays,
  CircleDollarSign,
  LayoutDashboard,
  Users,
  BarChart3,
  Hotel,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type DashboardSidebarProps = {
  role: Role;
};

export function DashboardSidebar({ role }: DashboardSidebarProps) {
  const pathname = usePathname();
  const allItems = [
    { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, roles: ["ADMIN", "MANAGER", "STAFF"] },
    { href: "/dashboard/rooms", label: "Kamar", icon: BedDouble, roles: ["ADMIN", "MANAGER", "STAFF"] },
    { href: "/dashboard/reservations", label: "Reservasi", icon: CalendarDays, roles: ["ADMIN", "MANAGER", "STAFF"] },
    { href: "/dashboard/customers", label: "Customer", icon: Users, roles: ["ADMIN", "MANAGER"] },
    { href: "/dashboard/payments", label: "Pembayaran", icon: CircleDollarSign, roles: ["ADMIN", "MANAGER"] },
    { href: "/dashboard/reports", label: "Laporan", icon: BarChart3, roles: ["ADMIN", "MANAGER"] },
  ];
  const items = allItems.filter((item) => item.roles.includes(role));

  return (
    <aside className="hidden min-h-screen bg-forest px-4 py-6 text-white lg:block">
      <Link href="/" className="flex items-center gap-3 px-3">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/10">
          <Hotel size={20} />
        </span>
        <div>
          <p className="font-semibold">UPRAK HOTEL</p>
          <p className="text-xs text-[#C9D7D1]">Hotel Operations</p>
        </div>
      </Link>
      <nav aria-label="Navigasi dashboard" className="mt-8 space-y-1">
        {items.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${
                active ? "bg-white text-forest" : "text-[#E7EFEB] hover:bg-white/10"
              }`}
            >
              <Icon size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
