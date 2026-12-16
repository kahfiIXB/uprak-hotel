"use client";

import type { Role } from "@prisma/client";
import { Hotel, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoutButton } from "@/src/components/auth/logout-button";
import { getDashboardNavigation, isDashboardRouteActive } from "@/src/components/dashboard/navigation-items";

type DashboardHeaderProps = {
  name: string;
  role: Role;
};

const roleLabels: Record<Role, string> = {
  ADMIN: "Administrator",
  MANAGER: "Manajer",
  STAFF: "Staf",
  CUSTOMER: "Customer",
};

export function DashboardHeader({ name, role }: DashboardHeaderProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const items = getDashboardNavigation(role);
  const sections = [...new Set(items.map((item) => item.section))];
  const currentItem = items.find((item) => isDashboardRouteActive(pathname, item.href));
  const initial = name.trim().slice(0, 1).toUpperCase() || "U";

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E3DACD] bg-white/95 shadow-[0_4px_18px_rgba(51,44,37,0.04)] backdrop-blur">
      <div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label={open ? "Tutup menu dashboard" : "Buka menu dashboard"}
            aria-expanded={open}
            aria-controls="dashboard-mobile-navigation"
            onClick={() => setOpen((value) => !value)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#E3DACD] bg-[#FAF7F0] text-forest transition-colors hover:bg-champagne focus-visible:outline-forest lg:hidden"
          >
            {open ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
          <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest text-white sm:grid lg:hidden">
            <Hotel size={19} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-[#80603D] sm:block">
              Panel operasional
            </p>
            <p className="truncate text-sm font-semibold text-espresso sm:text-base">
              {currentItem?.label ?? "VELORA"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2.5 rounded-xl border border-[#EAE3D8] bg-[#FAF7F0] py-1.5 pl-1.5 pr-3 sm:flex">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-forest text-sm font-semibold text-white" aria-hidden="true">
              {initial}
            </span>
            <div className="max-w-40">
              <p className="truncate text-xs font-semibold text-espresso">{name}</p>
              <p className="text-[11px] text-taupe">{roleLabels[role]}</p>
            </div>
          </div>
          <div className="sm:hidden">
            <span className="sr-only">Masuk sebagai {roleLabels[role]}: {name}</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-forest text-xs font-semibold text-white" aria-hidden="true">
              {initial}
            </span>
          </div>
          <LogoutButton />
        </div>
      </div>

      {open && (
        <nav
          id="dashboard-mobile-navigation"
          aria-label="Navigasi dashboard mobile"
          className="absolute left-3 right-3 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-b-2xl border border-t-0 border-[#E3DACD] bg-white p-3 shadow-[0_20px_40px_rgba(51,44,37,0.16)] lg:hidden"
        >
          <div className="mb-3 rounded-xl bg-[#FAF7F0] px-4 py-3 sm:hidden">
            <p className="text-sm font-semibold text-espresso">{name}</p>
            <p className="mt-0.5 text-xs text-taupe">{roleLabels[role]}</p>
          </div>
          {sections.map((section) => (
            <div key={section} className="mb-3 last:mb-0">
              <h2 className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-taupe">{section}</h2>
              <ul className="space-y-1">
                {items.filter((item) => item.section === section).map((item) => {
                  const active = isDashboardRouteActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpen(false)}
                        className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${
                          active ? "bg-[#E7F0EB] text-forest" : "text-espresso hover:bg-[#FAF7F0]"
                        }`}
                      >
                        <Icon size={17} aria-hidden="true" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </header>
  );
}
