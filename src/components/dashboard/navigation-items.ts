import type { Role } from "@prisma/client";
import {
  BarChart3,
  BedDouble,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  Hotel,
  LayoutDashboard,
  MessageSquareText,
  ScrollText,
  Sparkles,
  Star,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";

export type DashboardNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  section: string;
  roles: readonly Role[];
};

const navigationItems: DashboardNavItem[] = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, section: "Utama", roles: ["ADMIN", "MANAGER", "STAFF"] },
  { href: "/dashboard/rooms", label: "Kamar", icon: BedDouble, section: "Operasional", roles: ["ADMIN", "MANAGER", "STAFF"] },
  { href: "/dashboard/reservations", label: "Reservasi", icon: CalendarDays, section: "Operasional", roles: ["ADMIN", "MANAGER", "STAFF"] },
  { href: "/dashboard/housekeeping", label: "Housekeeping", icon: Sparkles, section: "Operasional", roles: ["ADMIN", "MANAGER", "STAFF"] },
  { href: "/dashboard/complaints", label: "Komplain", icon: MessageSquareText, section: "Operasional", roles: ["ADMIN", "MANAGER", "STAFF"] },
  { href: "/dashboard/room-types", label: "Tipe kamar", icon: Hotel, section: "Data hotel", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/customers", label: "Customer", icon: Users, section: "Data hotel", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/facilities", label: "Fasilitas", icon: Sparkles, section: "Data hotel", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/extra-services", label: "Layanan tambahan", icon: ClipboardList, section: "Data hotel", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/vouchers", label: "Voucher", icon: Ticket, section: "Data hotel", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/reviews", label: "Ulasan", icon: Star, section: "Data hotel", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/payments", label: "Pembayaran", icon: CircleDollarSign, section: "Laporan", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/reports", label: "Laporan", icon: BarChart3, section: "Laporan", roles: ["ADMIN", "MANAGER"] },
  { href: "/dashboard/audit-logs", label: "Audit log", icon: ScrollText, section: "Administrasi", roles: ["ADMIN"] },
];

export function getDashboardNavigation(role: Role) {
  return navigationItems.filter((item) => item.roles.includes(role));
}

export function isDashboardRouteActive(pathname: string, href: string) {
  return pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
}
