import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Hotel } from "lucide-react";

type AuthPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  asideDescription: string;
  children: ReactNode;
};

export function AuthPageShell({ eyebrow, title, description, asideDescription, children }: AuthPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-[#E3DACD] bg-ivory/90">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="inline-flex min-h-11 items-center gap-3 rounded-lg">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-forest text-white">
              <Hotel size={18} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-[0.12em] text-espresso">VELORA</span>
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-forest hover:bg-white">
            <ArrowLeft size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Kembali ke beranda</span>
            <span className="sm:hidden">Beranda</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[1fr_0.85fr] lg:gap-16 lg:py-16">
        <aside className="relative hidden min-h-[440px] overflow-hidden rounded-[28px] border border-white/60 bg-[radial-gradient(ellipse_at_80%_10%,rgba(231,216,195,0.9),transparent_38%),linear-gradient(145deg,#25483B_0%,#1D3D32_65%,#332C25_100%)] p-10 text-white shadow-[0_24px_60px_rgba(51,44,37,0.14)] lg:flex lg:flex-col lg:justify-between">
          <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/15" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full border border-white/15" />
          <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-[#E7D8C3]">Modern Boutique Hotel</p>
          <div className="relative max-w-lg">
            <div className="mb-5 h-px w-14 bg-[#B58B58]" />
            <p className="text-4xl font-semibold leading-tight tracking-tight">Ruang nyaman untuk perjalanan Anda.</p>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#D5DFD9]">
              {asideDescription}
            </p>
          </div>
          <p className="relative text-xs tracking-wide text-[#D5DFD9]">VELORA · HOSPITALITY</p>
        </aside>

        <section className="mx-auto w-full max-w-md rounded-3xl border border-[#E3DACD] bg-white p-6 shadow-[0_20px_55px_rgba(51,44,37,0.08)] sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#80603D]">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">{title}</h1>
          <p className="mt-3 text-sm leading-6 text-taupe">{description}</p>
          <div className="mt-7">{children}</div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-7xl flex-col gap-1 border-t border-[#E3DACD] px-5 py-5 text-xs text-taupe sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>VELORA · Modern Boutique Hotel</p>
        <p>Gunakan akun Anda untuk melanjutkan.</p>
      </footer>
    </div>
  );
}
