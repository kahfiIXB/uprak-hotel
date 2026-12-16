import Link from "next/link";
import { AuthForm } from "@/src/components/auth/auth-form";

export default function StaffLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="w-full max-w-md rounded-xl border border-[#E3DACD] bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-gold">Hotel Operations</p>
        <h1 className="mt-2 text-3xl font-semibold">Login staf</h1>
        <p className="mt-2 text-sm text-taupe">Untuk ADMIN, MANAGER, dan STAFF.</p>
        <div className="mt-6">
          <AuthForm endpoint="/api/auth/login" mode="staff-login" />
        </div>
        <Link href="/login" className="mt-5 block text-center text-sm text-taupe hover:text-forest">
          Login pelanggan
        </Link>
      </section>
    </main>
  );
}
