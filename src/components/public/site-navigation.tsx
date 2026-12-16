"use client";

import { Hotel, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoutButton } from "@/src/components/auth/logout-button";

export type SiteNavigationLink = {
  href: string;
  label: string;
  primary?: boolean;
};

function isActive(pathname: string, href: string) {
  const route = href.split("#")[0];
  return pathname === route || (route !== "/" && pathname.startsWith(`${route}/`));
}

export function SiteNavigation({
  links,
  showLogout,
}: {
  links: SiteNavigationLink[];
  showLogout: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  const linkClass = (link: SiteNavigationLink, mobile = false) => {
    const active = isActive(pathname, link.href);
    if (link.primary) {
      return mobile
        ? "flex min-h-11 items-center rounded-lg bg-forest px-3 text-sm font-semibold text-white hover:bg-[#1D3D32]"
        : "inline-flex min-h-11 items-center rounded-lg bg-forest px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#1D3D32]";
    }
    return mobile
      ? `flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${
          active ? "bg-[#E7F0EB] text-forest" : "text-espresso hover:bg-[#FAF7F0]"
        }`
      : `inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${
          active ? "bg-white text-forest shadow-sm ring-1 ring-[#E3DACD]" : "text-espresso hover:bg-white/80 hover:text-forest"
        }`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E3DACD] bg-ivory/95 shadow-[0_4px_18px_rgba(51,44,37,0.04)] backdrop-blur">
      <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" aria-label="VELORA - beranda" className="inline-flex min-h-11 shrink-0 items-center gap-3 rounded-lg">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-forest text-white shadow-sm">
            <Hotel size={18} aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-bold tracking-[0.12em] text-espresso">VELORA</span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-taupe sm:block">
              Modern boutique stay
            </span>
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className={linkClass(link)}
            >
              {link.label}
            </Link>
          ))}
          {showLogout && <LogoutButton />}
        </nav>

        <div className="relative lg:hidden">
          <button
            type="button"
            aria-label={open ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={open}
            aria-controls="public-mobile-navigation"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#D8CEBF] bg-white px-3 text-sm font-semibold text-espresso shadow-sm hover:bg-[#FAF7F0]"
          >
            {open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
            Menu
          </button>
          {open && (
            <nav
              id="public-mobile-navigation"
              aria-label="Navigasi utama mobile"
              className="absolute right-0 top-full mt-2 grid max-h-[calc(100dvh-6rem)] min-w-64 gap-1 overflow-y-auto rounded-2xl border border-[#E3DACD] bg-white p-3 shadow-[0_20px_40px_rgba(51,44,37,0.16)]"
            >
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive(pathname, link.href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={linkClass(link, true)}
                >
                  {link.label}
                </Link>
              ))}
              {showLogout && <div className="mt-2 border-t border-[#EEE8DE] pt-2"><LogoutButton /></div>}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
