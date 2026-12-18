"use client";

import type { Role } from "@prisma/client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getDashboardNavigation, isDashboardRouteActive } from "@/src/components/dashboard/navigation-items";
import { BrandLogo } from "@/src/components/brand-logo";

type DashboardSidebarProps = {
  role: Role;
};

export function DashboardSidebar({ role }: DashboardSidebarProps) {
  const pathname = usePathname();
  const items = getDashboardNavigation(role);
  const sections = [...new Set(items.map((item) => item.section))];

  return (
    <aside className="hidden min-h-screen flex-col bg-[#1D3D32] px-4 py-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto">
      <Link href="/dashboard" className="flex items-center gap-3 rounded-lg px-3">
        <BrandLogo size="medium" />
        <div>
          <p className="text-xs text-[#C9D7D1]">Panel operasional</p>
        </div>
      </Link>
      <nav aria-label="Navigasi dashboard" className="mt-8 flex-1 space-y-6">
        {sections.map((section) => (
          <div key={section}>
            <h2 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C9D7D1]">{section}</h2>
            <ul className="space-y-1">
              {items.filter((item) => item.section === section).map((item) => {
                const active = isDashboardRouteActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-lg border-l-2 px-3 text-sm font-semibold transition-colors ${
                        active
                          ? "border-gold bg-white text-forest shadow-sm"
                          : "border-transparent text-[#E7EFEB] hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon size={18} aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-8 border-t border-white/15 px-3 pt-4 text-xs leading-5 text-[#C9D7D1]">
        Lingkungan kerja internal
      </div>
    </aside>
  );
}
